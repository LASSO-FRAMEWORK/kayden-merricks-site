# Update the recruiting site

Edit [site.json](../src/content/site.json) with the confirmed details that are ready to share. Keep empty text as `""`, empty lists as `[]`, and the absent main reel as `null`. Section headings and navigation appear when there is enough data to display the section. The examples below illustrate the input shape only.

| What to update | JSON field | How to fill it |
| --- | --- | --- |
| Name, search and team information | `name`, `title`, `description`, `team` | Use approved copy. Update `hero.profile`, `hero.achievement`, `hero.intro`, `hero.shareProfile`, and `contact.profile` if the corresponding facts change. |
| Scouting summary | `scoutingSummary` | Add the two sentences Kayden or Sherm confirms. |
| Vitals | `vitals.position`, `height`, `weight`, `wingspan`, `jersey`, `gpa` | Text with units where useful, e.g. `"165 lb"` for weight. The GPA also updates the Academics card. |
| Hero action poster | `hero.poster.src`, `hero.poster.alt` | Add an approved 16:9 image to `src/assets/film/`, then use its filename such as `action.jpg` and describe the image. Astro generates the responsive WebP variants. Leave both empty to use the video's own thumbnail. |
| Main highlight and shorter clips | `highlights.reel`, `highlights.clips` | Add the main reel as a video object with its full `url`. Its heading uses `labels.reel`. Give each clip its own `title` describing the footage. Up to three clips display. YouTube and Vimeo links open inline, and other providers open at their source. For Vimeo or other providers, add an approved 16:9 `poster` filename from `src/assets/film/` and `posterAlt`. A full URL also works as a fallback. |
| Game film | `film[]` | Follow the existing objects. Use `title` for the approved event or opponent label including date and setting where supplied. Fill `result`, `line`, `trend`, `url` and `posterAlt` independently. Keep any supplied attribution in the stat sentence. `jersey` takes a confirmed number and color. For restricted film, set `access` to `true` for the approved coach-access note and email link. Replace the empty fourth array item only after a fourth film is confirmed. |
| Season averages | `stats.current`, `stats.prior`, `stats.sourceUrl` | Fill `ppg`, `rpg`, `apg`, `spg`, `bpg`, `fgPct`, `threePct`, `ftPct` with verified values and link the original stat sheet or profile. Use the percent sign in percentage values. Zero displays as a value. |
| Honors and game lines | `stats.honors[]`, `film[]` | One approved award per item. Stats reuses the approved game labels, stat lines and trend from the film entries. |
| Measurables | `measurables[]` | Each object needs `name`, `value`, `where`, and `when`, including for a verified vertical or wingspan. |
| Schedule | `schedule.games[]`, `schedule.invite` | Use objects with `date`, `opponent`, `site`, `venue`, `tip`, and `result`. Set `featured` to `true` for games coaches should flag. The invitation displays with the schedule. |
| Academics | `academics.act`, `sat`, `coursework[]`, `major`, `honors[]` | Scores and major are text. Add one checked item per list entry. The GPA is in `vitals.gpa`. |
| Character | `character.items[]`, `character.quote` | Enter `activity`, `role`, and `commitment` for each activity. Add quote `text`, coach `name`, and coach `title` after receiving permission. |
| About | `about.text` | Add 150–250 words from Kayden. Separate paragraphs with two JSON newline escapes, `\n\n`. |
| Gallery | `photos[]` | Put approved original files in `src/assets/photos/`. An entry uses `src` relative to that folder, required descriptive `alt`, and an optional `caption` with the date and event when confirmed. Use lowercase jpg, jpeg, png, webp, or avif extensions. |
| Contact and social profiles | `contact.email`, `hudl`, `instagram`, `x` | Use a plain email address and full HTTPS profile links. |
| Parent and coaches | `contact.parent`, `hsCoach`, `aauCoach` | Fill only publishable `name`, `phone`, `email`, and AAU `team`. Phone numbers become tappable links. The parent row requires a publishable phone number or email even when a name is already recorded. |
| Accent | `colors.accent` | Use an approved six-digit hex color after checking contrast on navy and the button text. Blank applies the preview gold. |
| Sharing | `ogImage`, `siteUrl`, `previewUrl` | Use a public path or full URL for the approved share image. Set `siteUrl` to the approved absolute origin before sharing the site. The local build defaults to `previewUrl`. The default share graphic is `public/share.png`. To regenerate it after copy changes, install Playwright Chromium and run `node scripts/share-image.mjs` from the site folder. |
| Optional analytics | `analytics.gaId` | Set a confirmed GA4 measurement ID beginning with `G-` to enable page and video-play events. |
| Preview indexing | `preview` | Keep `true` for the preview. On an approved release, switching it to `false` and running `npm run build` updates the robots meta tag, `public/robots.txt`, and `vercel.json` together. |

Use `npm ci`, `npm run build`, `npm test`, and `npm run preview` from this directory. For the browser checks, install Chromium with `npx playwright install chromium` and run `npm run verify:browser` with the preview server running.
