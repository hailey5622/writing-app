export interface PrivacyDetection {
  category: 'name' | 'school' | 'phone' | 'address' | 'email';
  label: string;
  match: string;
}

export interface PrivacyCheckResult {
  hasPII: boolean;
  detections: PrivacyDetection[];
}

const NON_SCHOOL_PREFIXES = new Set([
  'my',
  'our',
  'your',
  'their',
  'his',
  'her',
  'the',
  'a',
  'an',
  'this',
  'that',
  'in',
  'at',
  'on',
  'to',
  'from',
  'for',
  'of',
  'by',
  'with',
  'during',
  'after',
  'before',
  'since',
  'into',
  'about',
  'korean',
  'american',
  'local',
  'modern',
  'public',
  'private',
  'online',
  'graduate',
  'undergraduate',
  'medical',
  'law',
  'art',
  'business',
  'engineering',
]);

const PII_PATTERNS: Array<{
  category: PrivacyDetection['category'];
  label: string;
  regex: RegExp;
}> = [
  {
    category: 'phone',
    label: 'Phone number',
    regex: /(?:\+?82[-\s.]?)?01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}|\b\d{3}[-.\s]\d{3,4}[-.\s]\d{4}\b|\(\d{3}\)\s?\d{3}[-\s]\d{4}/g,
  },
  {
    category: 'email',
    label: 'Email address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    category: 'address',
    label: 'Street or home address',
    regex: /\b\d{1,5}\s+[A-Z][a-zA-Z0-9\s]{1,30}\s+(?:Street|St|Road|Rd|Avenue|Ave|Boulevard|Blvd|Lane|Ln|Drive|Dr|Way|Apt|Apartment)\b\.?|[가-힣]{2,10}(?:시|도)\s+[가-힣]{1,10}(?:구|군|시)\s+[가-힣0-9\s]{1,20}(?:동|로|길)\s*\d*/g,
  },
  {
    category: 'school',
    label: 'School or university name',
    regex: /\b(?:[A-Z][a-zA-Z'&-]+\s+){1,3}(?:University|College|High School|Middle School|Elementary School)\b|[가-힣]{2,12}(?:대학교|고등학교|중학교|초등학교)/g,
  },
  {
    category: 'name',
    label: 'Personal name',
    regex: /\b(?:my name is|name's|i am called|call me)\s+([A-Z][a-z]{1,20}(?:\s+[A-Z][a-z]{1,20})*)/gi,
  },
  {
    category: 'name',
    label: 'Personal name',
    regex: /\b(?:I am|I'm)\s+([A-Z][a-z]{1,20}\s+[A-Z][a-z]{1,20})\b/g,
  },
  {
    category: 'name',
    label: 'Friend or person full name',
    regex: /\b(?:friend|classmate|roommate|professor|teacher|mentor|partner|brother|sister|colleague)\s+([A-Z][a-z]{1,20}\s+[A-Z][a-z]{1,20})\b/g,
  },
  {
    category: 'name',
    label: 'Korean personal name pattern',
    regex: /(?:제 이름은|내 이름은|친구)\s*[가-힣]{2,4}/g,
  },
];

function isRealSchoolMatch(value: string): boolean {
  if (/[가-힣]/.test(value)) {
    return !/^(?:우리|내|이|그|저)(?:대학교|고등학교|중학교|초등학교)$/.test(value.trim());
  }
  const words = value.trim().split(/\s+/);
  if (words.length < 2) return false;
  const firstWord = words[0].toLowerCase();
  if (NON_SCHOOL_PREFIXES.has(firstWord)) {
    return false;
  }
  return true;
}

export function detectSensitiveInfo(text: string): PrivacyCheckResult {
  const detections: PrivacyDetection[] = [];
  const seen = new Set<string>();

  for (const { category, label, regex } of PII_PATTERNS) {
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const value = (match[1] ? match[1] : match[0]).trim();
      if (!value) continue;
      if (category === 'school' && !isRealSchoolMatch(value)) {
        continue;
      }
      const normalized = `${category}:${value.toLowerCase()}`;
      if (!seen.has(normalized)) {
        seen.add(normalized);
        detections.push({
          category,
          label,
          match: value,
        });
      }
    }
  }

  return {
    hasPII: detections.length > 0,
    detections,
  };
}

export function anonymizeDetectedInfo(text: string): string {
  let cleaned = text;
  const { detections } = detectSensitiveInfo(text);
  const replacementMap: Record<PrivacyDetection['category'], string> = {
    name: '[a friend]',
    school: '[my university]',
    phone: '[phone removed]',
    address: '[location]',
    email: '[email removed]',
  };

  for (const item of detections) {
    const escaped = item.match.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(escaped, 'g'), replacementMap[item.category]);
  }
  return cleaned;
}
