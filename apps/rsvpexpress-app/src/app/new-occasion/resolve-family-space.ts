import { IUserRecord, IUserSpaceBrief } from '@sneat/auth-models';
import { zipMapBriefsWithIDs } from '@sneat/space-models';

/**
 * Resolve the host's **family** space for creating a personal celebration — a
 * celebration is a happening in the host's family space
 * (personal-celebration#ac:creates-in-family-space).
 *
 * Selection rules:
 * - exactly one `family` space → use it;
 * - multiple `family` spaces → a **deterministic** default (lowest id) so the
 *   choice is stable across reloads (a richer picker is deferred);
 * - no `family` space → `null`, so the caller routes to a create-a-family-space
 *   step rather than failing.
 */
export function resolveFamilySpaceID(
  record?: IUserRecord | null,
): string | null {
  const families = (
    zipMapBriefsWithIDs<IUserSpaceBrief>(record?.spaces) ?? []
  ).filter((s) => s.brief.type === 'family');
  if (families.length === 0) {
    return null;
  }
  if (families.length === 1) {
    return families[0].id;
  }
  return [...families].sort((a, b) => a.id.localeCompare(b.id))[0].id;
}
