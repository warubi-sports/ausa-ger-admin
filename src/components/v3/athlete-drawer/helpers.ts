/**
 * AthleteDrawer Helper Functions
 *
 * Pitch and outreach text generation utilities.
 */

import { Athlete, Coach, University } from '../types';

export const generatePitchText = (a: Athlete): string => {
    return `
Subject: ${a.cohort} ${a.sport} Prospect - ${a.fullName}

Hi Coach,

I wanted to put ${a.firstName} on your radar.
${a.heightCm}cm ${a.position.primary} from ${a.citizenship}.

**Snapshot:**
${a.ai.quickSummary || a.scores.notes}

**Academics:**
GPA: ${a.academic.gpa.toFixed(1)}
SAT: ${a.academic.sat || 'N/A'}
Major: ${a.academic.major || 'Undecided'}

**Athletic Info:**
Height: ${a.heightCm}cm
Weight: ${a.weightKg}kg
${a.sprint30m ? `30m Sprint: ${a.sprint30m}s` : ''}

**Video & Profile:**
📺 Highlights: ${a.links.highlightVideo || 'Available on Request'}
📄 Full Profile: ${a.links.profile || 'Attached'}

Best,
[Your Name]
Athletes USA
`.trim();
};

export const generateWhatsAppText = (a: Athlete): string => {
    return `🚀 *${a.fullName}* (${a.cohort} ${a.sport})
📏 ${a.heightCm}cm | ⚖️ ${a.weightKg}kg
🎓 GPA: ${a.academic.gpa}
✨ ${a.ai.quickSummary}

🔗 Profile: ${a.links.profile || 'Link'}`;
};

export const generateSpecificCoachPitch = (a: Athlete, coach: Coach, uni: University): string => {
    return `
Subject: ${a.cohort} ${a.position.primary} for ${uni.name} - ${a.fullName}

Hi ${coach.name},

I know you're busy, but I have a ${a.citizenship} ${a.position.primary} who fits the ${uni.name} profile well.

${a.firstName} matches your academic standards (${a.academic.gpa} GPA, ${a.academic.sat || 'N/A'} SAT) and athletic level.

**Why he fits ${uni.name}:**
- Academically solid for admission.
- Budget matches (${a.budget.max >= uni.cost.outOfState ? 'Full Pay potential' : 'Needs partial scholarship'}).
- Plays at a high level (${a.history[0]?.league || 'Youth League'}).

**Profile:**
${a.links.profile || 'Link'}

Highlight: ${a.links.highlightVideo || 'Link'}

Best,
[Your Name]
Athletes USA
    `.trim();
};
