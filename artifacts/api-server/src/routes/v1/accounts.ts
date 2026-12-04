import { Router } from "express";
import { and, desc, eq, ilike, isNull, or } from "drizzle-orm";
import * as Contract from "@workspace/api-zod";
import {
  auditLogsTable,
  requireDb,
  locationsTable,
  schoolsTable,
  teacherProfilesTable,
  verificationDocumentsTable,
  verificationRecordsTable,
} from "@workspace/db";
import { requireAuth, requireRole } from "../../lib/auth-middleware";
import { HttpError } from "../../lib/errors";
import { verificationRecordView } from "../../lib/verification";
import { parseBody } from "./shared";

const router = Router();

router.get("/schools", async (request, response) => {
  const query = Contract.ListSchoolsQueryParams.safeParse(request.query);
  if (!query.success) {
    response.status(400).json({ error: "School filters are not valid." });
    return;
  }
  const filters = [eq(schoolsTable.status, "ACTIVE")];
  if (query.data.district) {
    filters.push(eq(schoolsTable.district, query.data.district.trim()));
  }
  if (query.data.search?.trim()) {
    const term = `%${query.data.search.trim().slice(0, 100)}%`;
    filters.push(
      or(
        ilike(schoolsTable.name, term),
        ilike(schoolsTable.area, term),
        ilike(schoolsTable.district, term),
      )!,
    );
  }
  const rows = await requireDb()
    .select({
      id: schoolsTable.id,
      name: schoolsTable.name,
      district: schoolsTable.district,
      area: schoolsTable.area,
    })
    .from(schoolsTable)
    .where(and(...filters))
    .orderBy(schoolsTable.district, schoolsTable.name)
    .limit(100);
  response.json(Contract.ListSchoolsResponse.parse(rows));
});

router.get(
  "/teacher-profile",
  requireAuth,
  requireRole("TEACHER"),
  async (request, response) => {
    const [profile] = await requireDb()
      .select({
        id: teacherProfilesTable.id,
        schoolId: schoolsTable.id,
        schoolName: schoolsTable.name,
        district: schoolsTable.district,
        area: schoolsTable.area,
        position: teacherProfilesTable.position,
        schoolStatus: schoolsTable.status,
        locationId: schoolsTable.locationId,
        locationName: locationsTable.name,
      })
      .from(teacherProfilesTable)
      .innerJoin(schoolsTable, eq(teacherProfilesTable.schoolId, schoolsTable.id))
      .leftJoin(locationsTable, eq(schoolsTable.locationId, locationsTable.id))
      .where(eq(teacherProfilesTable.userId, request.authUser!.id))
      .limit(1);
    if (!profile) throw new HttpError(404, "Teacher profile was not found.");
    response.json(Contract.GetTeacherProfileResponse.parse(profile));
  },
);

router.patch(
  "/teacher-profile",
  requireAuth,
  requireRole("TEACHER"),
  async (request, response) => {
    const input = parseBody(
      Contract.UpdateTeacherProfileBody,
      request.body,
      response,
    );
    if (!input) return;
    const [updated] = await requireDb()
      .update(teacherProfilesTable)
      .set({ position: input.position?.trim() || null, updatedAt: new Date() })
      .where(eq(teacherProfilesTable.userId, request.authUser!.id))
      .returning({
        id: teacherProfilesTable.id,
        schoolId: teacherProfilesTable.schoolId,
        position: teacherProfilesTable.position,
      });
    if (!updated) throw new HttpError(404, "Teacher profile was not found.");
    const [school] = await requireDb()
      .select({
        name: schoolsTable.name,
        district: schoolsTable.district,
        area: schoolsTable.area,
        status: schoolsTable.status,
        locationId: schoolsTable.locationId,
        locationName: locationsTable.name,
      })
      .from(schoolsTable)
      .leftJoin(locationsTable, eq(schoolsTable.locationId, locationsTable.id))
      .where(eq(schoolsTable.id, updated.schoolId))
      .limit(1);
    if (!school) throw new HttpError(404, "School was not found.");
    response.json(
      Contract.UpdateTeacherProfileResponse.parse({
        id: updated.id,
        schoolId: updated.schoolId,
        schoolName: school.name,
        district: school.district,
        area: school.area,
        position: updated.position,
        schoolStatus: school.status,
        locationId: school.locationId,
        locationName: school.locationName,
      }),
    );
  },
);

router.get("/verification", requireAuth, async (request, response) => {
  const database = requireDb();
  const records = await database
    .select()
    .from(verificationRecordsTable)
    .where(eq(verificationRecordsTable.userId, request.authUser!.id))
    .orderBy(desc(verificationRecordsTable.createdAt));
  const documents = await database
    .select({
      id: verificationDocumentsTable.id,
      recordId: verificationDocumentsTable.recordId,
    })
    .from(verificationDocumentsTable)
    .where(eq(verificationDocumentsTable.userId, request.authUser!.id));
  const documentCounts = new Map<string, number>();
  for (const document of documents) {
    if (document.recordId) {
      documentCounts.set(
        document.recordId,
        (documentCounts.get(document.recordId) ?? 0) + 1,
      );
    }
  }
  response.json(
    Contract.GetMyVerificationResponse.parse(
      records.map((record) =>
        verificationRecordView(record, request.authUser!.name, {
          documentCount: documentCounts.get(record.id) ?? 0,
        }),
      ),
    ),
  );
});

router.post(
  "/verification",
  requireAuth,
  requireRole("DONOR", "TEACHER"),
  async (request, response) => {
    const input = parseBody(
      Contract.SubmitVerificationBody,
      request.body,
      response,
    );
    if (!input) return;
    if (request.authUser!.role === "TEACHER") {
      throw new HttpError(
        400,
        "Teachers verify in two stages, identity and professional. Open Me > Verification to continue.",
      );
    }
    const database = requireDb();
    const note = input.note?.trim() || null;
    const record = await database.transaction(async (tx) => {
      const [latest] = await tx
        .select()
        .from(verificationRecordsTable)
        .where(
          and(
            eq(verificationRecordsTable.userId, request.authUser!.id),
            eq(verificationRecordsTable.type, "DONOR"),
          ),
        )
        .orderBy(
          desc(verificationRecordsTable.createdAt),
          desc(verificationRecordsTable.id),
        )
        .limit(1)
        .for("update");
      if (latest?.status === "VERIFIED") {
        throw new HttpError(409, "Your donor verification is already approved.");
      }
      const drafts = await tx
        .select({ id: verificationDocumentsTable.id })
        .from(verificationDocumentsTable)
        .where(
          and(
            eq(verificationDocumentsTable.userId, request.authUser!.id),
            eq(verificationDocumentsTable.stage, "IDENTITY"),
            isNull(verificationDocumentsTable.recordId),
          ),
        );
      if (drafts.length === 0) {
        throw new HttpError(
          400,
          "Attach at least one identity document before submitting for review.",
        );
      }

      let saved: typeof verificationRecordsTable.$inferSelect | undefined;
      if (latest?.status === "PENDING") {
        const [alreadyAttached] = await tx
          .select({ id: verificationDocumentsTable.id })
          .from(verificationDocumentsTable)
          .where(eq(verificationDocumentsTable.recordId, latest.id))
          .limit(1);
        if (alreadyAttached) {
          throw new HttpError(409, "A verification request is already being reviewed.");
        }
        [saved] = await tx
          .update(verificationRecordsTable)
          .set({
            applicantNote: note || latest.applicantNote,
            submittedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(verificationRecordsTable.id, latest.id),
              eq(verificationRecordsTable.status, "PENDING"),
            ),
          )
          .returning();
      } else {
        if (latest && latest.status !== "REJECTED") {
          throw new HttpError(409, "This verification request cannot be resubmitted yet.");
        }
        [saved] = await tx
          .insert(verificationRecordsTable)
          .values({
            userId: request.authUser!.id,
            type: "DONOR",
            status: "PENDING",
            applicantNote: note,
          })
          .returning();
      }
      if (!saved) {
        throw new HttpError(409, "A verification request could not be saved. Please try again.");
      }
      for (const draft of drafts) {
        await tx
          .update(verificationDocumentsTable)
          .set({ recordId: saved.id })
          .where(eq(verificationDocumentsTable.id, draft.id));
      }
      await tx.insert(auditLogsTable).values({
        actorUserId: request.authUser!.id,
        action: "VERIFICATION_SUBMITTED",
        targetType: "VERIFICATION",
        targetId: saved.id,
        metadata: { type: saved.type, documents: drafts.length },
      });
      return { record: saved, documentCount: drafts.length };
    });
    response.status(201).json(
      Contract.SubmitVerificationResponse.parse(
        verificationRecordView(record.record, request.authUser!.name, {
          documentCount: record.documentCount,
        }),
      ),
    );
  },
);

export default router;
