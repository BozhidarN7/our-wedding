# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Invited guests of Bozhidar and Sisi. They need to know when and where to go, how to prepare, and how to respond for themselves or others. The invitation should be easy to use on a phone, including when guests reopen it for directions on the wedding day.
- The couple and authorized organizers. They need to review the responses and plan attendance, meals, and accommodation without exposing guest details.

## Product Purpose

This is the Bulgarian-language invitation and practical guide for Bozhidar and Sisi's wedding on 15 May 2027. Success means guests can find the details for both ceremonies and submit a response without creating an account, and organizers can use those responses to prepare for the wedding.

## Operating Context

- The couple shares one invitation link through their existing personal channels. The invitation (`/`) presents the wedding date, countdown, schedule, venue directions, parking, dress guidance, FAQs, and how to reach the couple.
- The RSVP form (`/rsvp`) accepts one response covering 1 to 10 guests. The person filling it out does not have to include themselves. It records each guest's attendance and asks attending guests about dietary preferences and accommodation needs. Expressing an accommodation need is not a booking.
- Corrections, allergies, and privacy questions go to the couple directly through the channel the guest received the invitation on. The form does not ask for contact details or medical information.
- The protected, read-only organizer inbox (`/admin/rsvps`) is the place to review submitted responses. If enabled, private Telegram notifications carry only the submitter's name and guest count, not the full response.
- The invitation currently shows a schematic seating plan and tells guests that assignments will be available one month before the wedding. The diagram is not a guest lookup or an assigned seating list.

## Capabilities and Constraints

- The confirmed scope is the shared invitation, the account-free group RSVP, and the protected inbox. Household invite codes, guest accounts, self-service edits, and a full guest-management dashboard are not part of this scope.
- Collect guest responses only for wedding organization. Public pages must not reveal submitted guest data. Production RSVP submissions require an operator-approved retention cutoff; the cutoff is not a guest-facing RSVP deadline.
- Organizer sign-in is separate from the guest experience. A guest should not need the organizer login or a personalized access token to submit an RSVP.

## Evidence on Hand

- [Wedding content](components/invitation/wedding-content.ts) is the source for the couple's names, date, ceremony details, venues, schedule, and guest guidance. Preserve those facts unless the couple updates them.
- [Couple artwork and sharing preview](public/couple/) and [invitation music](public/music/) are existing assets for this wedding. The couple's animated story is part of the invitation, not a requirement for using it.
- The [RSVP endpoint](app/api/rsvp/route.ts) gates submissions on production configuration and a valid retention cutoff. The repository does not establish whether submissions or notifications are enabled in production.

## Product Principles

- Make wedding-day logistics easy to find and revisit, even for guests who skip the story.
- Make it possible to respond for others in one submission without making it unclear whose attendance or needs are being recorded.
- Keep sensitive conversations in the personal invitation channel, not in the RSVP form or public site.
- Keep the invitation recognizably from the couple while making directions, schedules, and RSVP instructions unambiguous.

## Accessibility & Inclusion

- Write guest-facing content and controls in Bulgarian, with mobile use, keyboard access, and clear labels in mind.
- Keep event information and the path to RSVP usable without WebGL or animation, respect reduced-motion preferences, and play music only when a guest chooses to enable it.
