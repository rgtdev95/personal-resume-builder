# Preserve employer names from work history

Date: 2026-12-07

## Context

Generated resumes sometimes showed an employer name different from the one
written in Work history: the model "tidied" names (re-casing, dropping or
rewording legal suffixes, rebranding). Work-history entries are free-form
Markdown with no structured company field, so the model is the only thing
that decides which text is the company name.

## Decision

- **Prompt rule.** The resume prompt says to copy each company name
  character-for-character, including suffixes, and never substitute a
  parent, client, account, or the target employer. It also states that the
  "use the job description's terminology" guidance never applies to employer
  names. The cover-letter prompt asks for the same when naming past employers.
- **Code check (`preserveCompanyNames`, `test/company-names.test.js`).** After
  generation, each `experience[].company` is located in the selected
  work-history text with case/spacing/punctuation-insensitive matching and
  replaced with the source's exact text. A Title/UPPER-case legal suffix that
  follows in the source is restored. A suffix the model added or reworded is
  stripped before a retry. The longest form found wins.
- **Visible fallback.** Names that can't be located stay as generated and are
  stored in `unverified_companies` (structured JSON only, never printed). The
  document viewer shows a no-print "Check employer names" notice.

Not adopted:

- A structured Company field per work-history entry. Entries can hold a whole
  pasted resume with several jobs, so this would need a schema and UI
  redesign. Revisit if the text-matching approach proves insufficient.
- A second AI call to repair names. More cost and still not deterministic.

## Consequences

Existing documents are unchanged until regenerated. Truncation to a shorter
phrase that also appears in the source (other than a dropped legal suffix)
is not detected. Job titles and dates are not checked.

While testing the notice, the viewer's `hidden` attribute was found to be
overridden by `.match-banner { display: flex }`, so an empty "0% match"
banner showed on cover letters. A global `[hidden] { display: none !important }`
rule in `public/style.css` fixes both banners.
