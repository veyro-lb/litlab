export type ContributionSubject = 'english' | 'biology';

type SubjectRecord = {
  contribution_subject?: string | null;
  source_page?: string | null;
  topics?: string | null;
};

const subjectKey = 'ibdplabs:contribution-subject';

function parseSubject(value: string | null | undefined): ContributionSubject | null {
  return value === 'biology' || value === 'english' ? value : null;
}

function subjectInHash(hash: string) {
  if (hash.split('?')[0] !== '#contribute') return null;
  const query = hash.split('?')[1]?.split('#')[0];
  return parseSubject(new URLSearchParams(query).get('subject'));
}

export function activeContributionSubject(): ContributionSubject {
  const explicitSubject = subjectInHash(location.hash);
  if (explicitSubject) return explicitSubject;
  try {
    return parseSubject(sessionStorage.getItem(subjectKey)) ?? 'english';
  } catch {
    return 'english';
  }
}

export function rememberContributionSubject(subject: ContributionSubject) {
  try { sessionStorage.setItem(subjectKey, subject); } catch {}
}

export function contributionLink(subject: ContributionSubject) {
  return `#contribute?subject=${subject}`;
}

export function contributionSubject(record: SubjectRecord): ContributionSubject {
  const [, fragment] = (record.source_page ?? '').split('#');
  const subject = parseSubject(record.contribution_subject) ?? subjectInHash('#' + (fragment ?? ''));
  if (subject) return subject;
  // Subject tags were added to the topics field before the portals were split.
  return /^\[BioLab\s*[—–-]\s*Biology\]/i.test(record.topics?.trim() ?? '') ? 'biology' : 'english';
}

export function contributionsForSubject<T extends SubjectRecord>(
  records: readonly T[] | null | undefined,
  subject = activeContributionSubject(),
): T[] {
  return (records ?? []).filter(record => contributionSubject(record) === subject);
}

// Existing reviewer role IDs describe the review context. The portal supplies the discipline.
export function reviewSubjectCopy(text: string): string {
  if (activeContributionSubject() !== 'biology') return text;
  return text
    .replaceAll('DP English A: Language & Literature', 'IB Biology SL / HL')
    .replaceAll('DP English A', 'IB Biology')
    .replaceAll('DP English', 'IB Biology')
    .replaceAll('English / Language & Literature', 'Biology')
    .replaceAll('English Teacher', 'Biology Teacher')
    .replaceAll('English + CAS', 'Biology + CAS');
}
