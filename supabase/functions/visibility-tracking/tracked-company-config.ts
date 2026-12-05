import { companyKey } from "./company-key.ts";
export type CompanyRegistryRow = Record<string, unknown>;
export type CompanyAssignmentRow = Record<string, unknown>;

export type TrackedCompanyConfigurationResult =
  | {
    ok: true;
    trackedRecord: CompanyRegistryRow;
    fixedTrackedId: string;
    directoryById: Map<string, CompanyRegistryRow>;
    validAssignments: CompanyAssignmentRow[];
  }
  | {
    ok: false;
    code: "TRACKED_COMPANY_REGISTRY_INCOMPLETE" | "TRACKED_COMPANY_ASSIGNMENT_INCOMPLETE";
    missingCategories: string[];
  };

/**
 * Validate the tracked-company setup without mutating project configuration.
 * Tracking runs must not create registry rows or assignments as a side effect:
 * setup belongs in the project settings workflow, not candidate processing.
 */
export function validateTrackedCompanyConfiguration(
  companyName: string,
  categoryNames: string[],
  assignments: CompanyAssignmentRow[],
  directoryRows: CompanyRegistryRow[],
): TrackedCompanyConfigurationResult {
  const trackedKey = companyKey(String(companyName || "Company"));

  const trackedRecord = directoryRows.find((row) =>
    row.is_tracked_company === true || String(row.normalized_key ?? "") === trackedKey
  );

  if (!trackedRecord || !String(trackedRecord.id ?? "")) {
    return {
      ok: false,
      code: "TRACKED_COMPANY_REGISTRY_INCOMPLETE",
      missingCategories: [...categoryNames],
    };
  }

  const directoryById = new Map<string, CompanyRegistryRow>(
    directoryRows.map((row) => [String(row.id), row]),
  );
  const validAssignments = assignments.filter((row) =>
    directoryById.has(String(row.company_id))
  );
  const fixedTrackedId = String(trackedRecord.id);
  const assignedTrackedCategories = new Set(validAssignments
    .filter((row) =>
      String(row.company_id) === fixedTrackedId &&
      String(row.role) === "tracked_company"
    )
    .map((row) => String(row.category)));

  const missingCategories = categoryNames.filter((category) =>
    !assignedTrackedCategories.has(category)
  );
  if (missingCategories.length) {
    return {
      ok: false,
      code: "TRACKED_COMPANY_ASSIGNMENT_INCOMPLETE",
      missingCategories,
    };
  }

  return {
    ok: true,
    trackedRecord,
    fixedTrackedId,
    directoryById,
    validAssignments,
  };
}
