## Website and mobile app must match

This is the patient mobile app. Its twin is the patient website (`../nairaclinic-patient-website`). Both must always do the same thing.

- Any change made here must also be made in the twin, whatever the change: a feature, a fix, a rule, a flow, wording, an API call, a status label or a validation. Do both in the same task, and don't treat this side as done until the twin is done too.
- Skip the twin only after a full check shows it already has the change. Read the actual code paths, screens and API calls there; don't assume from a file name or a search hit.
- Match the behaviour, rules, wording and data exactly. Build it with the twin's own components and patterns: web dialogs become bottom sheets or screens in the app, and app sheets become dialogs on the web.
- If the twin can't get the change yet (for example a native-only or web-only capability), say so plainly in your summary instead of leaving it out quietly.

## Push deep links

Tapping a push notification, or a row on the Notifications screen, must open the exact screen and item it is about: the consultation, the order, the pharmacy replies, the lab booking and so on. Never stop at the home page or the notifications list when the data says more.

- Every tap goes through `openNotification(data)` in `src/lib/deep-link.ts`. That function reads the notification's `dataJson`: its `kind`, the ids (`consultationId`, `requestId`, `shoppingRequestId`, `bookingId`, …) and its website `path`. It then picks the app screen and opens the item on top of it. `push-host.tsx` and `notifications-view.tsx` both call it; don't add another way to route a notification.
- Push data arrives as `dataJson` with every value turned into a string. Website `path` values (`/patients/...`, `/doctors/...`) are mapped to app routes there too.
- Adding a notification kind, or a screen one should land on, means adding its case to `deep-link.ts` in the same task. If the item can only be shown inside a tab (a sheet or an opener store, such as `showOrder`, `showRequest`, `showLabBooking`, `openConsultation`, or `?action=reschedule` on a doctor consultation), add or reuse an opener so the item itself opens, not just the tab.
- Notification buttons (`categoryId` presets in the backend's `push-actions.ts`) must be registered in `src/lib/push.ts` with the same ids, and handled in `push-host.tsx`.
