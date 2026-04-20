const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")
const puppeteer = require("puppeteer")

function isAiConfigured() {
    const apiKey = process.env.GOOGLE_GENAI_API_KEY
    return Boolean(apiKey) && !String(apiKey).includes("replace_me_with")
}

function getAi() {
    if (!isAiConfigured()) return null
    return new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY })
}

function makeMockInterviewReport({ selfDescription = "", jobDescription = "" }) {
    const title = (jobDescription || "").split("\n").find(Boolean)?.slice(0, 80) || "Interview Strategy"
    return {
        title,
        matchScore: 60,
        technicalQuestions: [
            {
                question: "Walk me through a recent project you built end-to-end.",
                intention: "Assess depth, ownership, and technical communication.",
                answer: "Use a structured flow: context → constraints → design → implementation → trade-offs → results."
            },
            {
                question: "How do you debug a production issue you cannot reproduce locally?",
                intention: "Assess debugging methodology and systems thinking.",
                answer: "Start from symptoms/impact, inspect logs/metrics/traces, narrow hypotheses, add instrumentation, validate fixes."
            }
        ],
        behavioralQuestions: [
            {
                question: "Tell me about a time you disagreed with a teammate and how you handled it.",
                intention: "Assess collaboration and conflict resolution.",
                answer: "Explain the situation, your viewpoint, how you listened, aligned on criteria, and the outcome."
            }
        ],
        skillGaps: [
            {
                skill: "Role-specific depth (tailor to JD keywords)",
                severity: "medium"
            }
        ],
        preparationPlan: [
            { day: 1, focus: "Job description breakdown", tasks: [ "Extract required skills and map to your examples", "Prepare 2 STAR stories (impact-focused)" ] },
            { day: 2, focus: "Technical practice", tasks: [ "Revise core concepts for the stack", "Do 5–10 practice questions aligned to the role" ] },
            { day: 3, focus: "Mock interview", tasks: [ "Do 1 mock interview (record yourself)", "Refine weak areas and finalize your pitch" ] },
        ],
        _note: selfDescription ? "Generated with mock AI (no API key configured)." : "Generated with mock AI (no API key configured)."
    }
}


const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {

    const prompt = `Generate an interview report for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}
`

    const ai = getAi()
    if (!ai) {
        return makeMockInterviewReport({ selfDescription, jobDescription })
    }

    const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: zodToJsonSchema(interviewReportSchema),
        }
    })

    return JSON.parse(response.text)


}



async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch()
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: "networkidle0" })

    const pdfBuffer = await page.pdf({
        format: "A4", margin: {
            top: "20mm",
            bottom: "20mm",
            left: "15mm",
            right: "15mm"
        }
    })

    await browser.close()

    return pdfBuffer
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const resumePdfSchema = z.object({
        html: z.string().describe("The HTML content of the resume which can be converted to PDF using any library like puppeteer")
    })

    const prompt = `Generate resume for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}

                        the response should be a JSON object with a single field "html" which contains the HTML content of the resume which can be converted to PDF using any library like puppeteer.
                        The resume should be tailored for the given job description and should highlight the candidate's strengths and relevant experience. The HTML content should be well-formatted and structured, making it easy to read and visually appealing.
                        The content of resume should be not sound like it's generated by AI and should be as close as possible to a real human-written resume.
                        you can highlight the content using some colors or different font styles but the overall design should be simple and professional.
                        The content should be ATS friendly, i.e. it should be easily parsable by ATS systems without losing important information.
                        The resume should not be so lengthy, it should ideally be 1-2 pages long when converted to PDF. Focus on quality rather than quantity and make sure to include all the relevant information that can increase the candidate's chances of getting an interview call for the given job description.
                    `

    const ai = getAi()
    let html = null

    if (!ai) {
        const safe = (s) => String(s || "").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: Arial, sans-serif; color: #111; }
      h1 { font-size: 20px; margin: 0 0 8px; }
      h2 { font-size: 14px; margin: 16px 0 6px; }
      .muted { color: #555; font-size: 12px; }
      pre { white-space: pre-wrap; word-wrap: break-word; font-size: 11px; background: #f6f6f6; padding: 10px; border-radius: 8px; }
    </style>
  </head>
  <body>
    <h1>Resume (Generated without AI key)</h1>
    <div class="muted">This is a basic template because GOOGLE_GENAI_API_KEY is not configured.</div>
    <h2>Self description</h2>
    <pre>${safe(selfDescription)}</pre>
    <h2>Job description</h2>
    <pre>${safe(jobDescription)}</pre>
    <h2>Original resume text</h2>
    <pre>${safe(resume)}</pre>
  </body>
</html>`
    } else {
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: zodToJsonSchema(resumePdfSchema),
            }
        })
        const jsonContent = JSON.parse(response.text)
        html = jsonContent.html
    }

    const pdfBuffer = await generatePdfFromHtml(html)

    return pdfBuffer

}

module.exports = { generateInterviewReport, generateResumePdf }