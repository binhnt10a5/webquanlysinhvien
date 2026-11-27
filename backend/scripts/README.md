# Academic data seeds

Run both scripts against the `edusms` database with SQL Server `sqlcmd` using UTF-8 input (`-f 65001`):

- `seed-academic-history.sql` maps student profiles from their class/program fields, creates completed terms and academic records using courses already in the catalog, and removes curriculum rows for missing courses. `MMT` is added as a major because the student data contains that program but the major catalog does not; its history uses only existing common courses.
- `seed-current-semester-flow.sql` configures cohort 2024 with a closed-registration semester that has a published timetable and a separate open-registration semester. It adds eligible course sections, registrations, tuition, and matching wallet transactions. Re-running it does not duplicate records or debit the wallet twice.

The generated academic records are synthetic development data, not official student records. Historical registrations have no charge and do not alter wallets. The current-semester script preserves existing wallet balances and transactions, adding only balanced top-ups and course charges required by its seeded registrations. Materials are served from `public/course-materials/`.
