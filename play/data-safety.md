# Data safety form: Music ConnectZ on Google Play, first release

Checked against `src/playApp.js` (what the Play app holds) on 27 December 2026. **Re-check this form whenever an app is added to
`PLAY_TABS`.** The form is a promise: if it says something isn't collected and the app asks for it, that breaks Google's rules.

Two questions that used to be open are closed for this release: sexual orientation, substance use, religion, politics, health and
rating people's looks are **not in the Play app** (`HIDE_SENSITIVE`). They exist on the website, for the same account.

| Google's category | Collected | Why | Shared with | Optional |
|---|---|---|---|---|
| Name (username), email address, password | yes | account | no | no |
| Phone number, birthday | yes | account; birthday sets the under-18 rules | no | yes |
| Other personal info: gender, languages, personality type, zodiac, skills, a bio | yes, if typed | profile | no | yes |
| Audio: voice recordings and music files | yes | scoring, posts, sessions, voice messages | Google (Gemini) scores it | yes |
| Videos | yes, if recorded or attached | scoring, posts, messages | Google (Gemini), when scored | yes |
| Photos | yes, if added | profile picture, posts, messages | no | yes |
| Messages in the app, and files sent in them | yes | MessageZ, one to one and in groups | no | yes |
| Other content: posts, comments, ratings, notes, lyrics, coach scores | yes | app function | text you ask the AI about goes to Google or Anthropic | yes |
| App activity: which apps you open (and whether on a phone, tablet or computer), steps through sign-up | yes | analytics; only the owner reads it | no | no |
| Device or other IDs: a random browser number, IP address | yes | security, duplicate accounts, analytics | no | no |
| Purchase history | yes, if you have a plan bought elsewhere | shows your plan | no | n/a |
| Location, contacts, calendar, health, orientation, beliefs | **no** | | | |

- Encrypted in transit: **yes**.
- People can ask for deletion: **yes**. In the app: ProfileZ, at the bottom. On the web: `https://www.musicconnectz.net/delete-account.html`.
- Sold: **no**. Advertising SDK: **none**.
- "Shared" is answered yes for Google and Anthropic because nothing in this code can tell which terms the API keys are on. If both are
  on paid terms that make them processors, it can move to no.
- Takes on Free are scored and not stored unless *Keep this take* is ticked; it starts ticked on Premium and StatZ.
