/**
 * Unit Tests for evalParser.js
 *
 * Tests all parsing functions that extract structured data from free-text evaluation notes.
 */

import { describe, it, expect } from 'vitest'
import {
    parseEvalNotes,
    getExtractionSummary,
    getUpdatableFields,
    bulkParseAthletes,
    getBulkParseSummary,
    FIELD_LABELS
} from './evalParser'

describe('parseEvalNotes', () => {
    describe('SAT parsing', () => {
        it('parses "SAT: 1220" format', () => {
            const result = parseEvalNotes('SAT: 1220')
            expect(result.extracted.sat_score).toBe(1220)
        })

        it('parses "SAT 1350" format (no colon)', () => {
            const result = parseEvalNotes('SAT 1350')
            expect(result.extracted.sat_score).toBe(1350)
        })

        it('parses "SAT:1400" format (no space)', () => {
            const result = parseEvalNotes('SAT:1400')
            expect(result.extracted.sat_score).toBe(1400)
        })

        it('parses "SAT/ACT: 1180" format', () => {
            const result = parseEvalNotes('SAT/ACT: 1180')
            expect(result.extracted.sat_score).toBe(1180)
        })

        it('rejects scores below 400', () => {
            const result = parseEvalNotes('SAT: 350')
            expect(result.extracted.sat_score).toBeUndefined()
        })

        it('rejects scores above 1600', () => {
            const result = parseEvalNotes('SAT: 1700')
            expect(result.extracted.sat_score).toBeUndefined()
        })

        it('is case insensitive', () => {
            const result = parseEvalNotes('sat: 1300')
            expect(result.extracted.sat_score).toBe(1300)
        })

        it('returns null for "SAT: tbd"', () => {
            const result = parseEvalNotes('SAT: tbd')
            expect(result.extracted.sat_score).toBeUndefined()
        })
    })

    describe('TOEFL parsing', () => {
        it('parses "TOEFL: 95" format', () => {
            const result = parseEvalNotes('TOEFL: 95')
            expect(result.extracted.toefl_score).toBe(95)
        })

        it('parses "TOEFL 100" format', () => {
            const result = parseEvalNotes('TOEFL 100')
            expect(result.extracted.toefl_score).toBe(100)
        })

        it('parses "TOEFL iBT: 105" format', () => {
            const result = parseEvalNotes('TOEFL iBT: 105')
            expect(result.extracted.toefl_score).toBe(105)
        })

        it('parses "TOEFL: iBT 110" format', () => {
            const result = parseEvalNotes('TOEFL: iBT 110')
            expect(result.extracted.toefl_score).toBe(110)
        })

        it('rejects scores above 120', () => {
            const result = parseEvalNotes('TOEFL: 125')
            expect(result.extracted.toefl_score).toBeUndefined()
        })

        it('is case insensitive', () => {
            const result = parseEvalNotes('toefl: 88')
            expect(result.extracted.toefl_score).toBe(88)
        })
    })

    describe('GPA parsing', () => {
        it('parses "GPA: 3.9" format', () => {
            const result = parseEvalNotes('GPA: 3.9')
            expect(result.extracted.gpa_overall).toBe(3.9)
        })

        it('parses "GPA 3.5" format', () => {
            const result = parseEvalNotes('GPA 3.5')
            expect(result.extracted.gpa_overall).toBe(3.5)
        })

        it('parses "GPA: approx. 4.0" format', () => {
            const result = parseEvalNotes('GPA: approx. 4.0')
            expect(result.extracted.gpa_overall).toBe(4.0)
        })

        it('parses "US GPA: 3.8" format', () => {
            const result = parseEvalNotes('US GPA: 3.8')
            expect(result.extracted.gpa_overall).toBe(3.8)
        })

        it('parses GPA with comma decimal (European format)', () => {
            const result = parseEvalNotes('GPA: 3,26')
            expect(result.extracted.gpa_overall).toBe(3.26)
        })

        it('parses GPA from longer text', () => {
            const result = parseEvalNotes('Grad school transfer. GPA 3.26 bachelor')
            expect(result.extracted.gpa_overall).toBe(3.26)
        })

        it('rejects GPA above 4.0', () => {
            const result = parseEvalNotes('GPA: 4.5')
            expect(result.extracted.gpa_overall).toBeUndefined()
        })

        it('is case insensitive', () => {
            const result = parseEvalNotes('gpa: 2.10')
            expect(result.extracted.gpa_overall).toBe(2.1)
        })
    })

    describe('Major parsing', () => {
        it('parses "Major: Psychology" format', () => {
            const result = parseEvalNotes('Major: Psychology')
            expect(result.extracted.intended_major).toBe('Psychology')
        })

        it('parses "Major: Business/Finance" format', () => {
            const result = parseEvalNotes('Major: Business/Finance')
            expect(result.extracted.intended_major).toBe('Business/Finance')
        })

        it('parses "Field of Study: Engineering" format', () => {
            const result = parseEvalNotes('Field of Study: Engineering')
            expect(result.extracted.intended_major).toBe('Engineering')
        })

        it('parses "Intended Major: Computer Science" format', () => {
            const result = parseEvalNotes('Intended Major: Computer Science')
            expect(result.extracted.intended_major).toBe('Computer Science')
        })

        it('parses "nutrition major" format (X major pattern)', () => {
            const result = parseEvalNotes('nutrition major')
            expect(result.extracted.intended_major).toBe('nutrition')
        })

        it('parses "business admin major" format (two-word major)', () => {
            const result = parseEvalNotes('business admin major')
            expect(result.extracted.intended_major).toBe('business admin')
        })

        it('strips Budget suffix from major', () => {
            const result = parseEvalNotes('Major: Psychology Budget: 10k')
            expect(result.extracted.intended_major).toBe('Psychology')
        })

        it('skips common non-major words', () => {
            const result = parseEvalNotes('tbd major')
            expect(result.extracted.intended_major).toBeUndefined()
        })

        it('skips "undecided major"', () => {
            const result = parseEvalNotes('undecided major')
            expect(result.extracted.intended_major).toBeUndefined()
        })

        it('limits major length to 200 characters', () => {
            const longMajor = 'A'.repeat(250)
            const result = parseEvalNotes(`Major: ${longMajor}`)
            expect(result.extracted.intended_major.length).toBeLessThanOrEqual(200)
        })
    })

    describe('Budget parsing', () => {
        it('parses "Budget: 10k" format', () => {
            const result = parseEvalNotes('Budget: 10k')
            expect(result.extracted.budget_min).toBe(10000)
        })

        it('parses "Budget: 15000" format', () => {
            const result = parseEvalNotes('Budget: 15000')
            expect(result.extracted.budget_min).toBe(15000)
        })

        it('parses "budget ~8k" format (tilde prefix)', () => {
            const result = parseEvalNotes('budget ~8k')
            expect(result.extracted.budget_min).toBe(8000)
        })

        it('parses "budget 8k" format (no colon)', () => {
            const result = parseEvalNotes('budget 8k')
            expect(result.extracted.budget_min).toBe(8000)
        })

        it('parses "budget $10k" format (dollar sign)', () => {
            const result = parseEvalNotes('budget $10k')
            expect(result.extracted.budget_min).toBe(10000)
        })

        it('parses "Budget: $15,000" format (comma separator)', () => {
            const result = parseEvalNotes('Budget: $15,000')
            expect(result.extracted.budget_min).toBe(15000)
        })

        it('parses budget from longer text', () => {
            const result = parseEvalNotes('budget ~8k, left footed CB')
            expect(result.extracted.budget_min).toBe(8000)
        })

        it('handles uppercase K', () => {
            const result = parseEvalNotes('Budget: 12K')
            expect(result.extracted.budget_min).toBe(12000)
        })

        it('rejects budgets over 100000', () => {
            const result = parseEvalNotes('Budget: 150000')
            expect(result.extracted.budget_min).toBeUndefined()
        })

        it('is case insensitive', () => {
            const result = parseEvalNotes('BUDGET: 20k')
            expect(result.extracted.budget_min).toBe(20000)
        })
    })

    describe('Height parsing', () => {
        it('parses 5\'8 format (feet/inches with apostrophe)', () => {
            const result = parseEvalNotes("5'8")
            expect(result.extracted.height_cm).toBe(173) // 5*30.48 + 8*2.54 = 172.72 rounded
        })

        it('parses 5\'8" format (with quotes)', () => {
            const result = parseEvalNotes('5\'8"')
            expect(result.extracted.height_cm).toBe(173)
        })

        it('parses 5`8 format (backtick)', () => {
            const result = parseEvalNotes('5`8')
            expect(result.extracted.height_cm).toBe(173)
        })

        it('parses "175cm" format', () => {
            const result = parseEvalNotes('175cm')
            expect(result.extracted.height_cm).toBe(175)
        })

        it('parses "175 cm" format (with space)', () => {
            const result = parseEvalNotes('175 cm')
            expect(result.extracted.height_cm).toBe(175)
        })

        it('rejects heights below 140cm', () => {
            const result = parseEvalNotes('130cm')
            expect(result.extracted.height_cm).toBeUndefined()
        })

        it('rejects heights above 220cm', () => {
            const result = parseEvalNotes('225cm')
            expect(result.extracted.height_cm).toBeUndefined()
        })

        it('rejects invalid feet values', () => {
            const result = parseEvalNotes("3'6") // Too short
            expect(result.extracted.height_cm).toBeUndefined()
        })

        it('rejects invalid inches values', () => {
            const result = parseEvalNotes("5'14") // Inches > 11
            expect(result.extracted.height_cm).toBeUndefined()
        })
    })

    describe('Combined parsing', () => {
        it('extracts multiple fields from one text', () => {
            const result = parseEvalNotes('SAT: 1250, GPA: 3.5, Major: Biology, Budget: 15k')
            expect(result.extracted.sat_score).toBe(1250)
            expect(result.extracted.gpa_overall).toBe(3.5)
            expect(result.extracted.intended_major).toBe('Biology')
            expect(result.extracted.budget_min).toBe(15000)
            expect(result.foundCount).toBe(4)
        })

        it('combines eval text and notes text', () => {
            const result = parseEvalNotes('SAT: 1200', 'GPA: 3.8')
            expect(result.extracted.sat_score).toBe(1200)
            expect(result.extracted.gpa_overall).toBe(3.8)
        })

        it('returns empty object when no data found', () => {
            const result = parseEvalNotes('No structured data here')
            expect(result.foundCount).toBe(0)
            expect(Object.keys(result.extracted)).toHaveLength(0)
        })

        it('handles null/undefined input', () => {
            const result = parseEvalNotes(null)
            expect(result.foundCount).toBe(0)
        })

        it('handles empty string input', () => {
            const result = parseEvalNotes('')
            expect(result.foundCount).toBe(0)
        })

        it('includes source preview (max 500 chars)', () => {
            const longText = 'A'.repeat(600)
            const result = parseEvalNotes(longText)
            expect(result.source.length).toBeLessThanOrEqual(500)
        })
    })
})

describe('getExtractionSummary', () => {
    it('returns message when no data found', () => {
        const result = { extracted: {}, foundCount: 0 }
        expect(getExtractionSummary(result)).toBe('No structured data found in eval notes')
    })

    it('formats single field correctly', () => {
        const result = { extracted: { sat_score: 1200 }, foundCount: 1 }
        expect(getExtractionSummary(result)).toBe('Found 1 field: SAT: 1200')
    })

    it('formats multiple fields correctly', () => {
        const result = {
            extracted: { sat_score: 1200, gpa_overall: 3.5 },
            foundCount: 2
        }
        const summary = getExtractionSummary(result)
        expect(summary).toContain('Found 2 fields')
        expect(summary).toContain('SAT: 1200')
        expect(summary).toContain('GPA: 3.5')
    })

    it('formats budget with currency', () => {
        const result = { extracted: { budget_min: 15000 }, foundCount: 1 }
        expect(getExtractionSummary(result)).toContain('$15,000')
    })

    it('formats height with cm suffix', () => {
        const result = { extracted: { height_cm: 180 }, foundCount: 1 }
        expect(getExtractionSummary(result)).toContain('180cm')
    })
})

describe('getUpdatableFields', () => {
    it('returns all fields when athlete has none', () => {
        const athlete = { sat_score: null, gpa_overall: null }
        const extracted = { sat_score: 1200, gpa_overall: 3.5 }
        const updates = getUpdatableFields(athlete, extracted)
        expect(updates).toEqual({ sat_score: 1200, gpa_overall: 3.5 })
    })

    it('skips fields that athlete already has', () => {
        const athlete = { sat_score: 1300, gpa_overall: null }
        const extracted = { sat_score: 1200, gpa_overall: 3.5 }
        const updates = getUpdatableFields(athlete, extracted)
        expect(updates).toEqual({ gpa_overall: 3.5 })
        expect(updates.sat_score).toBeUndefined()
    })

    it('treats empty string as updatable', () => {
        const athlete = { intended_major: '' }
        const extracted = { intended_major: 'Biology' }
        const updates = getUpdatableFields(athlete, extracted)
        expect(updates.intended_major).toBe('Biology')
    })

    it('treats undefined as updatable', () => {
        const athlete = { budget_min: undefined }
        const extracted = { budget_min: 10000 }
        const updates = getUpdatableFields(athlete, extracted)
        expect(updates.budget_min).toBe(10000)
    })

    it('returns empty object when all fields exist', () => {
        const athlete = { sat_score: 1300, gpa_overall: 3.8 }
        const extracted = { sat_score: 1200, gpa_overall: 3.5 }
        const updates = getUpdatableFields(athlete, extracted)
        expect(Object.keys(updates)).toHaveLength(0)
    })
})

describe('bulkParseAthletes', () => {
    it('parses athletes with eval_notes', () => {
        const athletes = [
            { id: '1', athlete_id: 'A1', first_name: 'John', last_name: 'Doe', eval_notes: 'SAT: 1200', sat_score: null },
            { id: '2', athlete_id: 'A2', first_name: 'Jane', last_name: 'Smith', eval_notes: 'GPA: 3.5', gpa_overall: null }
        ]
        const results = bulkParseAthletes(athletes)
        expect(results).toHaveLength(2)
        expect(results[0].extracted.sat_score).toBe(1200)
        expect(results[1].extracted.gpa_overall).toBe(3.5)
    })

    it('skips athletes without eval_notes', () => {
        const athletes = [
            { id: '1', first_name: 'John', last_name: 'Doe', eval_notes: null },
            { id: '2', first_name: 'Jane', last_name: 'Smith', eval_notes: '' }
        ]
        const results = bulkParseAthletes(athletes)
        expect(results).toHaveLength(0)
    })

    it('skips athletes when nothing found', () => {
        const athletes = [
            { id: '1', first_name: 'John', last_name: 'Doe', eval_notes: 'No structured data' }
        ]
        const results = bulkParseAthletes(athletes)
        expect(results).toHaveLength(0)
    })

    it('skips athletes when all fields already populated', () => {
        const athletes = [
            { id: '1', first_name: 'John', last_name: 'Doe', eval_notes: 'SAT: 1200', sat_score: 1300 }
        ]
        const results = bulkParseAthletes(athletes)
        expect(results).toHaveLength(0)
    })

    it('includes updatable count', () => {
        const athletes = [
            { id: '1', athlete_id: 'A1', first_name: 'John', last_name: 'Doe', eval_notes: 'SAT: 1200, GPA: 3.5', sat_score: null, gpa_overall: null }
        ]
        const results = bulkParseAthletes(athletes)
        expect(results[0].updatableCount).toBe(2)
    })

    it('also parses notes field', () => {
        const athletes = [
            { id: '1', athlete_id: 'A1', first_name: 'John', last_name: 'Doe', eval_notes: '', notes: 'SAT: 1150', sat_score: null }
        ]
        const results = bulkParseAthletes(athletes)
        expect(results).toHaveLength(1)
        expect(results[0].extracted.sat_score).toBe(1150)
    })
})

describe('getBulkParseSummary', () => {
    it('returns correct counts', () => {
        const results = [
            { updatable: { sat_score: 1200, gpa_overall: 3.5 } },
            { updatable: { sat_score: 1300 } },
            { updatable: { budget_min: 10000 } }
        ]
        const summary = getBulkParseSummary(results)
        expect(summary.totalAthletes).toBe(3)
        expect(summary.fieldCounts.sat_score).toBe(2)
        expect(summary.fieldCounts.gpa_overall).toBe(1)
        expect(summary.fieldCounts.budget_min).toBe(1)
        expect(summary.totalFields).toBe(4)
    })

    it('handles empty results', () => {
        const summary = getBulkParseSummary([])
        expect(summary.totalAthletes).toBe(0)
        expect(summary.totalFields).toBe(0)
    })
})

describe('FIELD_LABELS', () => {
    it('has labels for all parsed fields', () => {
        expect(FIELD_LABELS.sat_score).toBe('SAT Score')
        expect(FIELD_LABELS.toefl_score).toBe('TOEFL Score')
        expect(FIELD_LABELS.gpa_overall).toBe('GPA')
        expect(FIELD_LABELS.intended_major).toBe('Intended Major')
        expect(FIELD_LABELS.budget_min).toBe('Budget')
        expect(FIELD_LABELS.height_cm).toBe('Height')
    })
})
