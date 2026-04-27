/**
 * AI Prompt Templates for CBC-OS
 * These are designed to be sent to a Supabase Edge Function or direct AI API.
 */

export const AIPrompts = {
  /**
   * Generates a structured CBC lesson plan.
   */
  generateLessonPlan: (topic: string, grade: string, subject: string) => `
    You are an expert curriculum designer for Kenya's Competency-Based Curriculum (CBC).
    Generate a production-ready lesson plan for:
    - Grade: ${grade}
    - Subject: ${subject}
    - Topic: ${topic}

    The output MUST be a JSON object with the following structure:
    {
      "topic": "Topic Name",
      "outcomes": ["Outcome 1", "Outcome 2"],
      "activities": [
        {"step": 1, "description": "Intro..."},
        {"step": 2, "description": "Practical activity..."}
      ],
      "rubric": [
        {"level": "Exceeding Expectations", "criteria": "..."},
        {"level": "Meeting Expectations", "criteria": "..."},
        {"level": "Approaching Expectations", "criteria": "..."},
        {"level": "Below Expectations", "criteria": "..."}
      ]
    }
    
    Ensure activities are practical and learner-centered.
  `,

  /**
   * Generates a summary for parents based on assessment data.
   */
  generateParentSummary: (studentName: string, subject: string, scores: any[]) => `
    Based on the following assessment data for ${studentName} in ${subject}:
    ${JSON.stringify(scores)}

    Generate a 2-sentence summary for the parent to be sent via SMS/WhatsApp.
    - Sentence 1: Highlight a key competency the student has mastered or is meeting.
    - Sentence 2: Provide one actionable area where the parent can support the student.
    - Language: Encouraging and professional.
    - Max length: 160 characters.
  `
};
