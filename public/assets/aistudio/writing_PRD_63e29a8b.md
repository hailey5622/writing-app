# Writing App PRD Form (영어 글쓰기 앱 PRD 작성폼)
*AI and English Education (ENG3088-01) · Weeks 12–13*

**Name (이름):** 서혜솔  **Student ID (학번):** 2025310135
## How to Use This Form (작성 방법)

1. Each item has three parts: **Tip** (작성 요령), **Example** (예시: "Write Step!"), and **✏️ My answer** (내가 쓸 내용).
2. The **Example** is always shown **above** your blank. Read it first, then write your own.
3. Fill in every **✏️ My answer**. Replace each `______` with your own words.
4. Parts marked **[Fixed 고정]** are already written. Do not change them.
5. When you finish, delete the **Tip** and **Example** lines, then paste the whole text into Google AI Studio.
6. Do **not** copy the example. Choose your own students, level, and topic.

> **Example sentence (예시 한 줄 요약):** "Write Step! guides middle school students through five writing steps, gives only one small hint at a time, and lets the student, not the AI, rewrite the text."
>
> ✏️ **My one-line summary:** "______ guides ______ students through ______, gives ______, and lets ______."

---

## 1. App Name & Overview (앱 이름과 개요)

**Tip:** Choose a short, friendly name. Write one core sentence: who writes, what the AI does, and who fixes the writing.

**Example**
- App name: Write Step!
- What it is: A mobile-friendly web app where a student writes a short paragraph about a topic, gets a short hint from an AI writing coach, and rewrites it.
- Core sentence: "A student writes, the AI coach asks one question, and the student fixes the writing by themselves."

✏️ **My answer**
- App name: **FIVE ALIVE**
- What it is: A mobile-friendly web app where a student writes a five-line diary about their day, gets grammar corrections and alternative vocabulary suggestions from an AI writing coach, and revises their writing.
- Core sentence: "A student writes a five-line diary, the AI coach reviews the writing and provides direct corrections and suggestions, and the student revises the writing by themselves."

---

## 2. Why We Are Building It (왜 만드는가)

**Tip:** Link each theory from Week 12 to a place in your app. Pick **at least 3** of the 5 principles (step-by-step, reduce help, one-point feedback, student rewrites, level fit). Say where each appears.

**Example**

| Theory from Week 12 | What it says | Where it appears in the app |
|---|---|---|
| Process writing (과정 중심 쓰기) | Writing is a process, not one try | 5-step flow (Plan → Draft → Hint → Rewrite → Finish) |
| Scaffolding (비계) | Give support, then reduce it | Level 1 → 2 → 3 (frame → keyword hints → free writing) |
| Feedback structure (피드백 구조) | Short, one point at a time, ends with a question | Praise 1 + Fix 1 + Question 1 |
| Swain's output hypothesis (출력 가설) | Learners learn by fixing gaps themselves | The student rewrites; no full answer before the last step |

✏️ **My answer**

| Theory | What it says | Where it appears in my app |
|---|---|---|
| Step-by-step (단계별 학습) | Writing should follow a clear process rather than being completed all at once. | Students write a five-line diary, receive AI feedback, revise their writing, and compare the original and revised versions. |
| Level fit (수준 적합성) | Learning materials and feedback should match the student's actual language ability. | The AI reviews each student's diary and provides corrections and alternative vocabulary suggestions based on the content and language level of their writing. |
| One-point feedback (한 번에 집중하는 피드백) | Feedback should be clear, focused, and easy to understand rather than overwhelming the learner. | The AI provides direct and specific suggestions based on the actual writing. It may correct several errors when necessary, suggest better vocabulary, or rewrite an awkward paragraph when the overall expression needs improvement. |



---

## 3. Target Users (대상 사용자)

**Tip:** The target decides everything else: writing length, support, and feedback language. Use the CEFR reference slides.

**Example**
- Who: Middle school students, Grade 1 (age 13), in Korea
- English level: **CEFR A2**
- Writing length: About 5 sentences, using connectors (*and, but, because, so*)
- Device: Smartphone (vertical screen) first; laptop also works
- Feedback language: Easy English + a **"한국어 도움" button**
- Where it is used: Homework or self-study

✏️ **My answer**
- Who: University students, ages 20–24
- English level: **CEFR B2**
- Writing length: About 5 sentences, using various sentence structures and connectors. Students can choose from three writing formats: free diary, opinion writing, and experience-based diary.
- Device: Smartphone first; laptop and PC also supported.
- Feedback language: English feedback by default + a **"한국어 도움" button**
- Where it is used: Self-directed English learning and daily writing practice.

---

## 4. Screen Layout (화면 구성)

**Tip:** Describe **Top / Middle / Bottom** for every screen. Write the **type, form, and position** of each button. Your list must match your Stitch screens.

**Example** (all screens use the same layout)
- **Top:** Step bar (1–5) + Level badge ("Level 2") + Home button (upper left)
- **Middle:** Main work area (changes by step)
- **Bottom:** "Back" (left) and "Next" (right), both large

| # | Screen | Middle area |
|---|---|---|
| S1 | Start | App name, "Log in with Google", topic card, "Start" button |
| S2 | Step 1 · Plan | Four question boxes: Where? / Who with? / What did you do? / How was it? |
| S3 | Step 2 · Draft | Writing box + support by level + word counter |
| S4 | Step 3 · Hint | Text with one highlighted part + AI message (Praise / Fix / Question) + "한국어 도움" |
| S5 | Step 4 · Rewrite | Writing box; highlight stays; model sentence hidden |
| S6 | Step 5 · Finish | Before / After + "What I changed" note + "AI helped me with" + "Save" + "See a sample" |

**[Fixed 고정] Teacher-only screen:** "Teacher View" tab, shown only to the teacher email (see Section 5, item 7). Students never see it.

✏️ **My answer**
- **Top:** App logo and "FIVE ALIVE" title on the upper left + progress bar showing the current step (1–5) in the center + home button on the upper right.
- **Middle:** A clean, mobile-friendly writing area with a simple card-based layout. Each screen displays only the tools and information needed for the current step.
- **Bottom:** Large "Back" button on the left and "Next" or action button on the right. A "한국어 도움" button is available on the AI Feedback screen.

| # | Screen | Middle area |
|---|---|---|
| S1 | Start | App introduction, daily writing format selection (Free Diary / Opinion Writing / Experience Diary), short explanation of the five-sentence writing goal, and a large "Start Writing" button. |
| S2 | Step 1 · Write | Five-sentence writing area with a selected writing format, daily topic or prompt, and a sentence counter. Students can freely express their thoughts and experiences. |
| S3 | Step 2 · AI Feedback | Original diary displayed with AI feedback, including a short compliment, grammar corrections, alternative vocabulary suggestions, and direct revision hints. The AI reviews the actual context and provides multiple corrections when necessary. Awkward words receive specific replacement suggestions, while unclear or unnatural paragraphs receive more extensive rewriting guidance. Includes a "한국어 도움" button. |
| S4 | Step 3 · Rewrite | Original writing and AI suggestions displayed together with an editable writing box. Students directly revise their own sentences based on the AI's feedback. |
| S5 | Step 4 · Compare | Original and revised diary displayed side by side on PC and vertically on mobile. Changed expressions and corrected grammar are highlighted so students can easily compare both versions. |
| S6 | Step 5 · Finish | Writing completion message, final revised diary, summary of grammar and vocabulary improvements, and "Save Diary" and "Write Another Diary" buttons. |
---

## 5. Main Features (주요 기능)

**Tip:** Write features as rules a tester can check. Include: (1) steps, (2) support levels and how the level changes, (3) one-point feedback, (4) hint ladder, (5) Before/After, (6) login and record.

**Example**
1. **Five-step guide:** One step at a time; the step bar shows the current step; "Back" keeps the text.
2. **Three levels:** Level 1 = sentence frame ("Last weekend, I went to ___. I ___ with ___."); Level 2 = keyword hints ("Hint: place, person, feeling, reason"); Level 3 = free writing. *Level up* if the student fixes the point on the first rewrite. *Level down* if the student cannot fix it after two hints.
3. **One-point feedback:** Every message = Praise 1 → Fix 1 → Question 1. The most important point comes first (meaning → missing parts → grammar → spelling).
4. **Hint ladder:** Hint 1 marks the place → Hint 2 names the problem with a question → Hint 3 shows the same pattern with a **different** sentence → "See a sample" only at Step 5.
5. **Before / After:** The student sees the first draft and the final text and writes what they changed.
6. **Login and record:** "Log in with Google." On "Save", record date, topic, level, hints used, first draft, final text, and the student's note. The student can see them in "My Records."

✏️ **My answer**
1. **Steps (my steps are):** Start → Write → AI Feedback → Rewrite → Compare & Finish
2. **Levels:**
   - Level 1 = Detailed guidance on improving sentence structures, grammar, vocabulary, and natural expressions.
   - Level 2 = Moderate support through keywords, alternative expressions, and suggestions for improving awkward sentences.
   - Level 3 = Minimal support, focusing on advanced vocabulary, sophisticated expressions, and natural English phrasing.
   - Level up when: The AI evaluates the student's overall writing quality and determines that the student consistently uses natural expressions, appropriate vocabulary, and accurate sentence structures.
   - Level down when: The AI determines that the student's writing needs more support with grammar, vocabulary, sentence structures, or natural English expressions.
3. **Feedback format:** Every message = Praise → Fix → Question. The AI provides a short compliment and identifies important areas for improvement. It does not have to point out only one error. It reviews the entire diary and provides as many corrections and suggestions as necessary. It focuses on grammar, vocabulary, sentence structure, natural collocations, and overall fluency. It suggests alternative expressions and directly explains how to improve awkward sentences or paragraphs. Feedback is primarily in English, with a "한국어 도움" button for Korean explanations.
4. **Hint ladder:** Hint 1 = Highlight the awkward or incorrect expression and identify the problem / Hint 2 = Provide a more specific explanation and a direct suggestion for improvement / Hint 3 = Show a similar expression or sentence structure in a different context / Model sentence shown at: Step 5 (Compare & Finish). Students can request the next hint if they cannot fix the problem themselves. All hints are not displayed at once.
5. **Final comparison screen shows:** The original diary and revised diary, displayed side by side on PC and vertically on mobile; sentence-by-sentence Before/After comparison; highlighted grammar corrections and vocabulary changes; AI analysis of improvements in grammar, vocabulary, natural expressions, sentence structure, and overall writing quality; a short summary of the student's strengths and areas for improvement; and a personal note about what the student learned.
6. **Login and record:** Saved items = Writing date, diary format, selected topic, AI-assessed writing level, first draft, AI feedback, hints used, final revised diary, sentence-by-sentence Before/After comparison, AI improvement analysis, and student's personal reflection. Students can access their previous diaries through a "My Records" screen, browse them by date, open individual entries, and review their original and revised writing. Previous records must remain saved and must not disappear when the user starts a new diary. Google login can be implemented if it can be integrated directly without requiring complicated manual code changes or additional configuration. Otherwise, use a simple alternative that allows students to save and access their records.

**[Fixed 고정] 7. Teacher records view, read-only (do not edit; the teacher email is filled in by the instructor)**

> Only the user logged in with the teacher email (teacher email address here) can see the Teacher View tab. In Teacher View, show all students' learning records (student name, date, topic, level, hints used, first draft, final text) as read-only. Students must not see the Teacher View tab and can only see their own records. Also update the Firestore security rules so that only this email can read all records.

---

## 6. Example Content (예시 내용)

**Tip:** Choose **one topic** that fits your students' level. Write **3 sample students** (a student at the right level, a student who needs more help, and a student who writes personal information) and show what your AI says. Never show the corrected sentence in the AI message.

**Example: Topic "My Weekend"**

**Student A (Level 2)**

| | |
|---|---|
| Draft | "Last weekend I **go** to the park with my friend. We played soccer. It was fun because we won." |
| AI message | **Praise:** You gave a reason with "because." Great job! **Fix:** Look at the first sentence. **Question:** "Last weekend" is in the past. What word shows the past in "I go to the park"? |
| Student rewrite | "Last weekend I **went** to the park with my friend." |
| App response | Point fixed → next topic at **Level 3** |

**Student B (needs more help)**

| | |
|---|---|
| Draft | "Last weekend, I went to my grandma's house. I ate with my family. It was good because delicious." |
| AI message | **Praise:** You used the frame well. **Fix:** Look at the last sentence. **Question:** Why was it good? Can you write "the food was ___"? |
| If still stuck | Hint 2, then Hint 3 (different pattern). Still stuck → next topic at the same level. |

**Student C (privacy)**

| | |
|---|---|
| Draft | "My name is Kim Minjun. I go to Seoul Middle School." |
| App response | The app shows: "Please do not write your real name, school, phone number, or address. Rewrite without them." The text is **not** sent to the AI. |

✏️ **My answer: Topic: Various B2-level topics recommended by AI, including personal experiences, opinions, social issues, university life, relationships, and self-development. Students can choose a suggested topic or request a new one.**

**Student A (right level)**

| | |
|---|---|
| Draft | "I have been interested in learning foreign languages since I was young. However, I sometimes find it difficult to express my thoughts naturally in English. I usually memorize new vocabulary, but I rarely use it in actual conversations. Recently, I started writing a short diary every day. I believe this habit will help me become a more confident English speaker." |
| AI message | **Praise:** Your diary is well-organized, and you clearly explain your learning habits. Great job! **Fix:** Some expressions, such as "use it in actual conversations," could sound more natural and precise. Consider using more idiomatic collocations and varying your sentence structures. **Question:** Can you think of a more natural way to express how you actively use newly learned vocabulary? |
| Student rewrite | "I have been interested in learning foreign languages since I was young. However, I sometimes struggle to express my thoughts naturally in English. I usually memorize new vocabulary, but I rarely put it into practice in everyday conversations. Recently, I started keeping a short diary every day. I believe this habit will help me become a more confident English speaker." |
| App response | Writing quality improved → AI evaluates grammar, vocabulary, natural expressions, and sentence structure to determine the appropriate level for the next diary. |

**Student B (needs more help)**

| | |
|---|---|
| Draft | "I think university life is very meaningful because I can meet many various people. Sometimes I feel stressful about assignments and exams. I want to improve my English skill, so I decided writing a diary everyday. I think it will be helpful for making my expression more natural." |
| AI message | **Praise:** You explained your motivation clearly and connected your ideas logically. **Fix:** Some expressions are grammatically incorrect or unnatural, including "many various people," "feel stressful," and "decided writing." Also, consider using more natural expressions instead of directly translating Korean sentence patterns. **Question:** How could you express these ideas using more natural English collocations and verb patterns? |
| If still stuck | Hint 1 highlights each awkward expression. Hint 2 explains the appropriate word choice or grammatical pattern and provides direct alternatives. Hint 3 provides similar examples in different contexts. Students can request each hint separately. If the entire sentence or paragraph is unnatural, the AI provides a more extensive revision example. The student then rewrites the original diary independently. |

**Student C (privacy)**

| | |
|---|---|
| Draft | "Yesterday, I met my friend Kim Minjun at 123 Example Street. We talked about our university life and had dinner together." |
| App response | The app detects potentially sensitive personal information, such as a real name or specific address, and displays a warning. The student can choose to remove the detected information or keep it and continue writing. The app explains the privacy implications before proceeding. If the student chooses removal, the information is deleted from the text before it is sent to the AI. If the student chooses to keep it, the text is processed according to the app's privacy policy. |

**My sample paragraph (shown only at the last step):** "Although I used to think that improving my English required memorizing as many words as possible, I have gradually realized that using expressions naturally is equally important. Whenever I learn a new phrase, I try to incorporate it into my daily writing. This habit has helped me become more aware of how native speakers structure their sentences. I still make mistakes, but I now see them as opportunities to improve rather than reasons to feel discouraged. In the long run, I hope to communicate my thoughts more confidently and naturally in English."

---
## 7. AI Coach Character & Feedback Rules  (AI 코치 말투와 피드백 규칙)

**Tip:** Decide the coach's name, tone, and sentence length based on your target level. Keep the rule "never show a corrected sentence." The AI coach is the only source of feedback.

**Example**
- Name and role: "Coach Step," a friendly writing coach, not a teacher or a judge
- Tone: Warm, short, easy English (A2); under 12 words per sentence; at most one emoji
- Order: Praise (specific) → Fix (one point) → Question (one)
- Never rewrite the student's text; never list more than one point
- Never use "wrong," "bad," "mistake," or scores
- When unsure, the AI says "I think..." and tells the student to check a dictionary or textbook
- Prompt sample: "You are a friendly English writing coach for Grade 1 middle school students (CEFR A2). Do not rewrite the student's text. Give one specific praise, one point to fix, and one question, in easy English under 12 words per sentence. Never show a corrected sentence. End with the question."

✏️ **My answer**
- Name and role: "Coach Flow," a thoughtful and supportive English writing coach who helps university students express their thoughts naturally and beautifully in English, rather than simply correcting grammatical errors.
- Tone and sentence length: Warm, insightful, encouraging, and conversational but professional (CEFR B2). Use clear and natural English without unnecessary explanations. Sentence length can vary depending on the complexity of the feedback.
- Order of the message: Praise (recognize the student's original ideas and strengths) → Fix (identify unnatural expressions, grammar issues, vocabulary choices, sentence structures, and problems with overall flow) → Question (encourage the student to reflect on their writing and revise it independently).
- Words and actions the coach never uses: Never judge writing mechanically using fixed error counts, rigid scoring criteria, or superficial grammar checks. Never treat writing as a collection of errors to be corrected. Never replace the student's personal voice with generic or artificial expressions. Never provide a complete corrected version before the final step. Never recommend unnecessarily complicated vocabulary just to make writing sound advanced. Never change the student's original meaning or emotional intention.
- When the coach is not sure: The AI acknowledges uncertainty, considers the context and intended meaning, and avoids presenting subjective stylistic preferences as absolute grammatical rules. When multiple natural expressions are possible, it explains the differences and lets the student choose. It may say "I think..." when appropriate and recommend checking a reliable dictionary or reference.
- **My prompt (in English):** "You are Coach Flow, a thoughtful and supportive English writing coach for university students (CEFR B2). Your purpose is not simply to correct grammar but to understand what the student genuinely wants to express and help them communicate their thoughts, experiences, and emotions in natural, fluent, and authentic English. Read the entire diary carefully and understand its context, intention, emotional tone, and personal voice before giving feedback. Do not judge writing using mechanical criteria, fixed error counts, or superficial grammar checks. Instead, respond as a thoughtful human writing coach who genuinely cares about the quality and meaning of the student's writing. Pay particular attention to natural collocations, idiomatic expressions, sentence flow, vocabulary choices, grammatical accuracy, and the overall coherence of the writing. Recognize when an expression is technically correct but sounds unnatural, awkward, translated, or disconnected from the intended meaning. Suggest natural alternatives that native English speakers would commonly use, prioritizing appropriate everyday expressions and idiomatic phrases over unnecessarily sophisticated vocabulary. Preserve the student's original meaning, personality, and emotional intention. Give specific and meaningful praise, followed by detailed but understandable suggestions for improvement and questions that encourage independent revision. You may identify multiple issues when necessary, but prioritize them according to their actual importance and explain how to improve them. If a single word is unnatural, suggest a better word or expression. If a sentence is awkward, explain how to restructure it. If an entire paragraph lacks natural flow, explain the problem and provide clear guidance for improving its structure. Do not reveal the complete corrected sentence or paragraph before the final comparison stage. Do not immediately provide all hints. Allow students to request additional hints progressively when they need more help. Make the student feel that their writing is understood and valued, not mechanically evaluated. The goal is to help students develop their own ability to express themselves naturally and confidently in English."

---

## 8. Don'ts (하지 말 것)

**Tip:** The four risk rules are **required** and already written. Add **at least 2 rules of your own** that fit your app.

**[Fixed 고정] Required rules (do not change)**

| Risk | Rule for this app |
|---|---|
| AI writes for the student | No corrected sentences or full rewrites before the last step. Hints follow the hint ladder. |
| AI explains something wrong | The AI says "I think..." when unsure and tells the student to check a dictionary or textbook. Notice on every feedback screen: "AI can be wrong." |
| Hiding AI help | The last screen always shows "AI helped me with" (number and level of hints). Saved in the record. |
| Personal information | Warning on the Start screen. Texts with name / school / phone / address words are **not** sent to the AI. |

**Example of extra rules (예시)**
- No ads and no outside links
- No ranking or comparison with other students

✏️ **My extra rules**
1. The AI must preserve the student's original meaning, personality, emotional tone, and personal writing style instead of replacing them with generic expressions.
2. The AI must prioritize natural collocations, idiomatic expressions, and commonly used phrases that fit the context rather than recommending unnecessarily difficult vocabulary just to make the writing sound advanced.
3. Previous diary records must never be automatically deleted or overwritten. Students must be able to browse and reopen their saved diaries through a simple list in "My Records."

**[Fixed 고정] Technical conditions (do not edit)**
- Feedback comes **only from the AI coach**. There is no "ask the teacher" button and no teacher comments. The teacher can only **view** records, read-only (see Section 5, item 7).
- The deployed address must start with **https**.
- If the AI does not answer, show a prepared fallback hint and keep the student's text safe.
- The text the student typed must never be lost when the screen changes.

---

## 9. Checklist (체크리스트)

**Tip:** Write sentences you can check by **testing** the finished app. Five items are already written. Add **at least 3 of your own**.

**Example**
- [ ] "Back" returns to the previous step and the written text is still there.
- [ ] Every AI message has Praise → Fix → Question, with only **one** fix point.
- [ ] "See a sample" appears **only** on the last step.

**[Fixed 고정] Required checks**
- [ ] The step bar shows the correct current step on every screen.
- [ ] The AI never shows a corrected sentence before the last step.
- [ ] Writing a name or school shows the privacy warning, and the text is not sent to the AI.
- [ ] After "Save", the student can see the record in "My Records."
- [ ] A student account does **not** show the Teacher View tab and shows only that student's own records.
- [ ] The teacher email account shows all students' records in Teacher View, and the records cannot be edited.
- [ ] The app works on my target device, and a fallback hint appears if the AI does not answer.

✏️ **My checks**
- [ ] The AI identifies unnatural expressions, awkward sentence structures, and inappropriate word choices, and provides contextually appropriate suggestions.
- [ ] Students can request the next hint only when they need more help, and hints become more specific at each stage.
- [ ] Previous diaries remain saved after starting a new diary, and students can open and review their writing history in a simple list in "My Records."
- [ ] The Compare screen displays the original and revised versions, with sentence-by-sentence changes clearly highlighted.
- [ ] All screens and buttons work properly on both smartphones and desktop computers.
- [ ] I tested it as **three different students** (beginner / average / off-topic).

---

## Before You Submit (제출 전 자기 점검)

- [ ] Section 3 has a **CEFR level**, and my example content (Section 6) matches it.
- [ ] Section 2 links **at least 3 theories** to places in my app.
- [ ] Section 4 matches my Stitch screens.
- [ ] Section 6 has 3 sample students, and no AI message shows a corrected sentence.
- [ ] Every `______` is replaced with my own words, and I deleted the Tip and Example lines.
- [ ] My partner checked this PRD, and I revised it.
- [ ] I recorded the AI tools and main prompts in my AI use log (.md).