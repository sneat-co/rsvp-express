// Draft persistence for the anonymous-first /new-occasion form.
//
// When submit has to bounce through interactive sign-in (only when invisible
// anonymous sign-in is unavailable), the visitor's filled-in form must survive
// the full-page login redirect. sessionStorage is per-tab and survives the
// same-tab redirect round-trip; it is cleared on successful create.
export interface INewOccasionDraft {
  readonly title: string;
  readonly start: string;
  readonly location: string;
  readonly description: string;
  readonly durationMinutes: number;
}

const DRAFT_KEY = 'rsvpexpress.new-occasion.draft';

export function saveNewOccasionDraft(draft: INewOccasionDraft): void {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage unavailable (private mode quirks) — losing the draft is
    // preferable to breaking the sign-in hand-off.
  }
}

export function loadNewOccasionDraft(): INewOccasionDraft | undefined {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) {
      return undefined;
    }
    const v = JSON.parse(raw) as Partial<INewOccasionDraft>;
    return {
      title: typeof v.title === 'string' ? v.title : '',
      start: typeof v.start === 'string' ? v.start : '',
      location: typeof v.location === 'string' ? v.location : '',
      description: typeof v.description === 'string' ? v.description : '',
      durationMinutes:
        typeof v.durationMinutes === 'number' && v.durationMinutes > 0
          ? v.durationMinutes
          : 60,
    };
  } catch {
    return undefined;
  }
}

export function clearNewOccasionDraft(): void {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}
