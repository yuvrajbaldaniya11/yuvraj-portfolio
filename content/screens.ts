import type { AppScreen } from "./types";

// Captured app screens, per project slug. Files are under /public/projects/<slug>/.
//
// How they were captured (2026-12-24):
// - Expo apps with a web build (candlewise, Y2K, Freshmint, Terminal, Trailhead, Milan): run locally with
//   `expo start --web` and captured with Playwright at iPhone size (390x844 @3x). Milan ran in its built-in
//   demo mode (no Firebase), so every Star, chat and number on its screens is the app's own demo data.
// - Candlestick (React Native CLI, no web build): the released Android app, offline so no ads show.
// - Calendar Planner: the app's own QA captures in its repo (docs/evidence), test data only.
// - Social Media Blocker: the app's Figma design exports (screenshotSource "design" on the project).
// - LoveJoy, DocScanner, MoneyTracker, WorldClock, Auto Clicker, Photo & Video Resizer, Password Manager and Candlestick
//   Expo — Dark Mode: frames exported by the owner from the Avatari Apps Figma file (2026-12-25), also "design".
//   MoneyTracker, WorldClock, Candlestick Dark and the Password Manager home were exported at 1x, so they are
//   375-390px wide (LoveJoy's onboarding and two of its screens too); the rest are 720px. LoveJoy's chat,
//   partner-account and profile screens were left out: they show a person's name or user names. Names, photos and logins on them are the designs' placeholder content.
// - Live apps with no local build to run (Evergreen Basket, Scaniz, Pickup Lines, Truth or Dare, Prank Sound,
//   Messages, Lobby): the screenshots from each app's own Google Play listing (screenshotSource "store").
//   Evergreen's are plain app screens and sit in the phone frame; the others are promo art that already draws
//   a device and a caption, so they are shown as plain cards (frame "none"). Duplicate tablet uploads and any
//   screen showing a phone number were left out. Evergreen's delivery partner screens are from that app's own
//   listing ("Evergreenbasket partner"), with the signed-in partner's name blurred.
// - Taali: its live site at iPhone size, signed in by the owner in a separate browser profile (the build is
//   private behind sign-in). The admin pages were left out: they name each song's source.
// - Daily Hacks and UnifiedClubs (React Native CLI, no web build): their repos run locally on Expo web through
//   react-native-web, in a scratch copy with web stand-ins for gradient and icon modules; the repos were not changed.
//   All names, events and posts are the apps' own placeholder data.
// - TicTacToe: the dev build on the owner's test phone (vivo), its JS served by Metro from a scratch copy of the
//   repo; the robot opponent and the player's own stats only. Status and navigation bars cropped.
// - Contacts V1, V2 and V3, Message App V2, Messenger V3: their builds on the owner's test phone, inside a temporary
//   Android user made for the capture, holding only 20 made-up contacts (555-01xx numbers, example.com emails).
//   The owner's own contacts and messages were never on screen. Contacts V2's JS came from Metro in a scratch copy.
//   Messenger V3 runs in its own demo mode (fictional fixtures, never the phone's SMS store). Message App V2 has no
//   demo mode, so a scratch-copy debug build (separate package id) swapped its native SMS module for made-up
//   conversations and was never given SMS permission.
// - This Portfolio: the dev server on localhost at iPhone size, dark theme.
// Status and navigation bars are cropped; each file is 720px wide.

export const screens = {
  "candlestick": [
    { src: "/projects/candlestick/01-home.webp", alt: "Home: quiz, bullish, bearish and chart pattern libraries, and indicators", kind: "feature", width: 720, height: 1410 },
    { src: "/projects/candlestick/02-bullish-patterns.webp", alt: "Bullish candlestick list with a mini chart per pattern", kind: "feature", width: 720, height: 1410 },
    { src: "/projects/candlestick/03-pattern-detail.webp", alt: "Hammer pattern detail with its chart and explanation", kind: "feature", width: 720, height: 1410 },
    { src: "/projects/candlestick/04-quiz-categories.webp", alt: "Seven quiz categories, from chart quiz to strategy quiz", kind: "feature", width: 720, height: 1410 },
    { src: "/projects/candlestick/05-chart-quiz.webp", alt: "Chart quiz question with four answers", kind: "feature", width: 720, height: 1410 },
  ],
  "candlestick-virtual-trading": [
    { src: "/projects/candlestick-virtual-trading/01-onboarding-1.webp", alt: "Onboarding: read the market, trade smarter", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-virtual-trading/02-onboarding-2.webp", alt: "Onboarding: trade real charts, risk nothing", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-virtual-trading/03-onboarding-3.webp", alt: "Onboarding: learn daily, grow steadily", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-virtual-trading/04-lesson.webp", alt: "Doji lesson with a chart and how-to-spot checklist", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-virtual-trading/05-chart.webp", alt: "Bitcoin candlestick chart with moving average, timeframes and buy and sell", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-virtual-trading/06-practice.webp", alt: "Practice tab with the $10,000 virtual account", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-virtual-trading/07-markets.webp", alt: "Markets list with crypto prices and daily change", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-virtual-trading/08-quizzes.webp", alt: "Quiz zone topics", kind: "feature", width: 720, height: 1558 },
  ],
  "candlewise-y2k": [
    { src: "/projects/candlewise-y2k/01-onboarding-1.webp", alt: "Onboarding: learn to read candles, with a labelled candle", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlewise-y2k/02-onboarding-2.webp", alt: "Onboarding: $10,000 of practice money at live prices", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlewise-y2k/03-onboarding-3.webp", alt: "Onboarding: lessons in your own language", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlewise-y2k/04-home.webp", alt: "Home with the next lesson dial and unit stickers", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlewise-y2k/05-lesson.webp", alt: "Lesson: meet the candle", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlewise-y2k/06-chart.webp", alt: "Gold market page with a monthly candlestick chart", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlewise-y2k/07-markets.webp", alt: "Markets with favourites and sparklines", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlewise-y2k/08-quiz.webp", alt: "Quiz zone with topics and practice modes", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlewise-y2k/09-progress.webp", alt: "Progress: level, streak and sticker sheets", kind: "feature", width: 720, height: 1558 },
  ],
  "candlestick-charts-trading": [
    { src: "/projects/candlestick-charts-trading/01-onboarding-1.webp", alt: "Onboarding: learn to read candles", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-charts-trading/02-onboarding-2.webp", alt: "Onboarding: practice with virtual money at live prices", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-charts-trading/03-onboarding-3.webp", alt: "Onboarding: learn in your language", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-charts-trading/04-setup.webp", alt: "Setup: language, goal and daily goal", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-charts-trading/05-lesson.webp", alt: "Doji lesson", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-charts-trading/06-practice.webp", alt: "Practice account with real prices", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-charts-trading/07-trade.webp", alt: "Start a trade sheet with recent and favourite markets", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-charts-trading/08-markets.webp", alt: "Markets with top mover and favourites", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-charts-trading/09-chart.webp", alt: "Solana market page with a candlestick chart", kind: "feature", width: 720, height: 1558 },
  ],
  "candlestick-patterns-trading": [
    { src: "/projects/candlestick-patterns-trading/01-onboarding-1.webp", alt: "Onboarding step 1: learn to read candles", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-patterns-trading/02-onboarding-2.webp", alt: "Onboarding step 2: $10,000 of pretend money", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-patterns-trading/03-onboarding-3.webp", alt: "Onboarding step 3: pick from 37 languages", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-patterns-trading/04-onboarding-4.webp", alt: "Onboarding step 4: choose what to do first", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-patterns-trading/05-home.webp", alt: "Home with the welcome gift and first lesson", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-patterns-trading/06-lesson.webp", alt: "Lesson: what is a candle", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-patterns-trading/07-chart.webp", alt: "Bitcoin chart with SMA 20, timeframes and buy and sell", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-patterns-trading/08-markets.webp", alt: "Markets list with favourites", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-patterns-trading/09-picture-quiz.webp", alt: "Picture quiz: name the pattern in the amber box", kind: "feature", width: 720, height: 1558 },
  ],
  "candlestick-trailhead": [
    { src: "/projects/candlestick-trailhead/01-onboarding-1.webp", alt: "Onboarding: learn to read candles", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/02-onboarding-2.webp", alt: "Onboarding: practise with $10,000 of virtual money", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/03-onboarding-3.webp", alt: "Onboarding: learn in your own language", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/04-setup.webp", alt: "Setup: language and daily goal", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/05-home.webp", alt: "Library home with the next topic and categories", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/06-topic.webp", alt: "Doji topic with a chart and how to spot it", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/07-chart.webp", alt: "Bitcoin practice chart with an order ticket", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/08-markets.webp", alt: "Markets with top mover and favourites", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/09-flashcards.webp", alt: "Flashcards", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/candlestick-trailhead/10-progress.webp", alt: "Progress by category and the last seven days", kind: "feature", width: 720, height: 1558 },
  ],
  "milan": [
    { src: "/projects/milan/01-login.webp", alt: "Login: Fast Login and member login", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/milan/02-home.webp", alt: "Home with Milan Stars, daily reward and filters", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/milan/03-live.webp", alt: "Live tab with Stars streaming now", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/milan/04-live-room.webp", alt: "Live room with chat, gifts and video call", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/milan/05-star-profile.webp", alt: "Star profile with ratings, fans and video call", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/milan/06-chat.webp", alt: "Chat with quick replies and gifts", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/milan/07-match.webp", alt: "Milan Match: random video call", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/milan/08-daily-check-in.webp", alt: "Daily check-in streak popup", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/milan/09-me.webp", alt: "Me tab with coins, diamonds and Star mode", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/milan/10-vip-club.webp", alt: "VIP Club passes compared", kind: "feature", width: 720, height: 1558 },
  ],
  "calendar-planner": [
    { src: "/projects/calendar-planner/01-month.webp", alt: "Month view with holidays, moon phases and goals", kind: "feature", width: 720, height: 1496 },
    { src: "/projects/calendar-planner/02-tasks.webp", alt: "Tasks grouped into overdue, today and upcoming", kind: "feature", width: 720, height: 1496 },
    { src: "/projects/calendar-planner/03-day.webp", alt: "Day view with the now line", kind: "feature", width: 720, height: 1496 },
    { src: "/projects/calendar-planner/04-notes.webp", alt: "Notes with a pinned checklist", kind: "feature", width: 720, height: 1496 },
    { src: "/projects/calendar-planner/05-stats.webp", alt: "Weekly stats: events, tasks and time by category", kind: "feature", width: 720, height: 1496 },
    { src: "/projects/calendar-planner/06-special-days.webp", alt: "Special days: birthdays and countdowns", kind: "feature", width: 720, height: 1496 },
    { src: "/projects/calendar-planner/07-month-dark.webp", alt: "Month view in dark mode", kind: "feature", width: 720, height: 1410 },
  ],
  "social-media-blocker": [
    { src: "/projects/social-media-blocker/01-login.webp", alt: "Login screen design", kind: "onboarding", width: 720, height: 1561 },
    { src: "/projects/social-media-blocker/02-dashboard.webp", alt: "Dashboard design: screen time, streak and app lock", kind: "feature", width: 720, height: 1532 },
    { src: "/projects/social-media-blocker/03-schedule.webp", alt: "Schedule design: focus sessions and ideas", kind: "feature", width: 720, height: 2431 },
    { src: "/projects/social-media-blocker/04-timer.webp", alt: "Focus timer design with take a break", kind: "feature", width: 720, height: 1606 },
    { src: "/projects/social-media-blocker/05-session.webp", alt: "Session summary design", kind: "feature", width: 720, height: 1606 },
    { src: "/projects/social-media-blocker/06-profile.webp", alt: "Profile design with focus hours and day streak", kind: "feature", width: 720, height: 1561 },
  ],
  "messenger-v3": [
    { src: "/projects/messenger-v3/01-consent.webp", alt: "Your data, explained: what the app reads and why, before it reads anything", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/messenger-v3/02-permissions.webp", alt: "A few permissions: messages, contacts and phone", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/messenger-v3/03-inbox.webp", alt: "Inbox in the liquid-glass theme: favourites, unread markers, read-only senders and a failed send", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/messenger-v3/04-chat.webp", alt: "A conversation with a contact header, reactions, delivery status and the SIM it went out on", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/messenger-v3/05-group.webp", alt: "A group conversation with each sender named", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/messenger-v3/06-contacts.webp", alt: "Contacts: an A to Z list with a side index", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/messenger-v3/07-menu.webp", alt: "Menu: group chats, favourites, archived, scheduled, shared media and blocked", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/messenger-v3/08-personalize.webp", alt: "Personalize a chat: bubble colour, wallpaper and avatars, with a live preview", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/messenger-v3/09-settings.webp", alt: "Settings: notifications, personalize, quick replies, default SMS app, blocked, archived and scheduled", kind: "feature", width: 720, height: 1404 },
  ],
  "evergreen-basket": [
    { src: "/projects/evergreen-basket/01-home.webp", alt: "Home: delivery location, search, category tabs, a fresh-produce banner and the vegetable shelf", kind: "feature", width: 720, height: 1436, group: "Customer app" },
    { src: "/projects/evergreen-basket/02-categories.webp", alt: "Categories: fresh fruit, vegetables, dry fruits and combo packs", kind: "feature", width: 720, height: 1451, group: "Customer app" },
    { src: "/projects/evergreen-basket/03-vegetables.webp", alt: "Fresh vegetables by shelf, with discount badges and add-to-cart buttons", kind: "feature", width: 720, height: 1438, group: "Customer app" },
    { src: "/projects/evergreen-basket/04-cart.webp", alt: "Cart with quantity steppers, item weights and the order total", kind: "feature", width: 720, height: 1436, group: "Customer app" },
    { src: "/projects/evergreen-basket/05-menu.webp", alt: "Menu: orders, addresses, wallet, profile, language and support", kind: "feature", width: 720, height: 1455, group: "Customer app" },
    { src: "/projects/evergreen-basket/06-delivery-dashboard.webp", alt: "Delivery partner app: order-accepting switch, daily collection, cash balance, pending, return and total orders, and earnings", kind: "feature", width: 720, height: 1499, group: "Delivery partner app" },
    { src: "/projects/evergreen-basket/07-delivery-menu.webp", alt: "Delivery partner app menu: profile, language, support and account settings", kind: "feature", width: 720, height: 1491, group: "Delivery partner app" },
  ],
  "scaniz": [
    { src: "/projects/scaniz/01-scan-qr.webp", alt: "Scan any QR code instantly: the camera scanner on a QR code", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/scaniz/02-scan-barcode.webp", alt: "Scan any barcode: the scanner reading a product barcode", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/scaniz/03-result.webp", alt: "See your result: a scanned code with design, edit and share options", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/scaniz/04-create.webp", alt: "Custom QR codes for everything: Wi-Fi, email, link, phone, social and more", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/scaniz/05-style.webp", alt: "Customise your QR code: body and position-marker styles", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/scaniz/06-history.webp", alt: "Easy access to scan history: past scans by date", kind: "feature", width: 720, height: 1280, frame: "none" },
  ],
  "pickup-line-generator": [
    { src: "/projects/pickup-line-generator/01-line-card.webp", alt: "Find the perfect pickup line: a line card with share-as-text and share-as-image", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/pickup-line-generator/02-categories.webp", alt: "Categories from hookup and romantic to dirty and cheesy", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/pickup-line-generator/03-line.webp", alt: "Instant lines: one line full screen, with like, save, copy and share", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/pickup-line-generator/04-menu.webp", alt: "Menu: favourites, line of the day, line maker and settings", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/pickup-line-generator/05-maker.webp", alt: "Create your own pickup lines: the line maker with text, colour and font tools", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/pickup-line-generator/06-conversation.webp", alt: "Turn lines into real conversations: a sample chat", kind: "feature", width: 720, height: 1280, frame: "none" },
  ],
  "truth-or-dare": [
    { src: "/projects/truth-or-dare/01-modes.webp", alt: "Multiple game modes for endless fun: Truth or Dare, Never Have I Ever and Love Dice", kind: "feature", width: 720, height: 1558, frame: "none" },
    { src: "/projects/truth-or-dare/02-modes-cards.webp", alt: "Exciting modes to enjoy with friends", kind: "feature", width: 720, height: 1558, frame: "none" },
    { src: "/projects/truth-or-dare/03-game-mode.webp", alt: "Game modes for every occasion: classic, family, party, teens, funny and couple", kind: "feature", width: 720, height: 1558, frame: "none" },
    { src: "/projects/truth-or-dare/04-truth-or-dare.webp", alt: "A player’s turn: truth or dare?", kind: "feature", width: 720, height: 1558, frame: "none" },
    { src: "/projects/truth-or-dare/05-spin-or-random.webp", alt: "Spin the wheel or roll the dice to pick who goes next", kind: "feature", width: 720, height: 1558, frame: "none" },
    { src: "/projects/truth-or-dare/06-bottle.webp", alt: "Spin the bottle to pick the next player", kind: "feature", width: 720, height: 1558, frame: "none" },
  ],
  "prank-sound": [
    { src: "/projects/prank-sound/01-intro.webp", alt: "The ultimate prank sound app", kind: "feature", width: 720, height: 1290, frame: "none" },
    { src: "/projects/prank-sound/02-hair-trimmer.webp", alt: "Hair trimmer prank: play, timer and loop controls", kind: "feature", width: 720, height: 1290, frame: "none" },
    { src: "/projects/prank-sound/03-stun-gun.webp", alt: "Realistic stun gun effects", kind: "feature", width: 720, height: 1290, frame: "none" },
    { src: "/projects/prank-sound/04-ghost.webp", alt: "Ghost scream to terrify your friends", kind: "feature", width: 720, height: 1290, frame: "none" },
    { src: "/projects/prank-sound/05-air-horn.webp", alt: "Air horn to blast the fun", kind: "feature", width: 720, height: 1290, frame: "none" },
    { src: "/projects/prank-sound/06-sounds.webp", alt: "Endless funny sound effects: the sound grid", kind: "feature", width: 720, height: 1290, frame: "none" },
  ],
  "message-app": [
    { src: "/projects/message-app/01-inbox.webp", alt: "Smart SMS message app: the inbox", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/message-app/02-chat.webp", alt: "Fast SMS message app: a conversation", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/message-app/03-attachments.webp", alt: "Send photos via SMS: gallery, contact, audio, file, location and schedule", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/message-app/04-schedule.webp", alt: "Schedule messages: pick a date to send", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/message-app/05-customize.webp", alt: "Customise the message app: backgrounds, avatar colour, bubbles and font", kind: "feature", width: 720, height: 1280, frame: "none" },
  ],
  "lobby": [
    { src: "/projects/lobby/01-game-mode.webp", alt: "Choose a game mode with friends", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/lobby/02-gossip-wheel.webp", alt: "Spin the wheel to expose secrets: the gossip wheel", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/lobby/03-rival.webp", alt: "Pick your rival or friend pair: a head-to-head vote", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/lobby/04-question.webp", alt: "A spicy question gets revealed: vote yes or no", kind: "feature", width: 720, height: 1280, frame: "none" },
    { src: "/projects/lobby/05-voting.webp", alt: "Head-to-head voting: every player’s pick", kind: "feature", width: 720, height: 1280, frame: "none" },
  ],
  "portfolio": [
    { src: "/projects/portfolio/01-home.webp", alt: "Home: the hero with the signature, role, and links to the work and the résumé", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/portfolio/02-app-previews.webp", alt: "App previews: each app’s real screens fanned on its brand colour, stacking as you scroll", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/portfolio/03-work-index.webp", alt: "Work index: every app and project, with its screens on the card", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/portfolio/04-case-study-screens.webp", alt: "A case study’s Screens section: the phone pages through every screen of the app", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/portfolio/05-notes.webp", alt: "Engineering Notes: 24 articles in seven topics, filterable by topic", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/portfolio/06-about.webp", alt: "About: what I do, from React Native apps to the Node.js back end", kind: "feature", width: 720, height: 1558 },
  ],
  "taali": [
    { src: "/projects/taali/01-sign-in.webp", alt: "Sign-in in Gujarati: log in with Google or email, the owner approves the account, then Taali opens", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/taali/02-home.webp", alt: "Home in Navratri mode: one tap starts nonstop Garba, with garba, raas, dandiya and mataji shortcuts", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/taali/03-by-category.webp", alt: "Gujarati music by category: pick garba, raas, dandiya or bhajan, then an artist and their songs", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/taali/04-garba.webp", alt: "Garba page: play all or shuffle across thousands of songs, then artists and their songs", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/taali/05-search.webp", alt: "Search with genre chips, trending searches and browse-by-style tiles", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/taali/06-library.webp", alt: "Your library: liked songs, recently played and playlists", kind: "feature", width: 720, height: 1558 },
  ],
  "daily-hacks": [
    { src: "/projects/daily-hacks/01-onboarding-1.webp", alt: "Onboarding: discover top tricks and tips", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/daily-hacks/02-onboarding-2.webp", alt: "Onboarding: make life easier every day", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/daily-hacks/03-onboarding-3.webp", alt: "Onboarding: share your own favourite hacks", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/daily-hacks/04-language.webp", alt: "Language picker at the end of onboarding", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/daily-hacks/05-sign-in.webp", alt: "Sign in with Google or Apple, or skip", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/daily-hacks/06-home.webp", alt: "Home feed: categories, then trending hacks to like, share and save", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/daily-hacks/07-browse.webp", alt: "Browse all: kitchen, tech, health, study, beauty, money, cleaning and home hacks", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/daily-hacks/08-profile.webp", alt: "Profile settings: share, rate, privacy policy, version, update and language", kind: "feature", width: 720, height: 1558 },
  ],
  "unifiedclubs": [
    { src: "/projects/unifiedclubs/01-home.webp", alt: "Home: Unified Clubs, where events start, with Join An Event", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/unifiedclubs/02-events.webp", alt: "Events: featured club nights with Buy Ticket", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/unifiedclubs/03-events-by-city.webp", alt: "Events by city, each with date, time, address, tickets and details", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/unifiedclubs/04-profile.webp", alt: "Profile: account type, phone, email, name, role and experience", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/unifiedclubs/05-my-events.webp", alt: "My events with edit and delete, then my tickets", kind: "feature", width: 720, height: 1558 },
  ],
  "docscanner": [
    { src: "/projects/docscanner/01-dashboard.webp", alt: "Dashboard: folders and recent documents, with the scan button", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/docscanner/02-documents.webp", alt: "Document list with page counts and dates", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/docscanner/03-scan-edit.webp", alt: "Scanned page with crop corners, and share, compress, watermark, crop and rotate", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/docscanner/04-document-actions.webp", alt: "Document actions: share, email, delete, save to cloud or gallery, batch edit, lock and move", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/docscanner/05-tools.webp", alt: "PDF tools: open, merge, add page, split, page size, edit, password, and format converters", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/docscanner/06-settings.webp", alt: "Settings: theme, date format, favourites, template name, scan quality and cloud sync", kind: "feature", width: 720, height: 1558 },
  ],
  "candlestick-expo-dark": [
    { src: "/projects/candlestick-expo-dark/01-onboarding.webp", alt: "Onboarding: begin your journey to financial success", kind: "onboarding", width: 375, height: 811 },
    { src: "/projects/candlestick-expo-dark/02-language.webp", alt: "Language picker", kind: "onboarding", width: 375, height: 811 },
    { src: "/projects/candlestick-expo-dark/03-home.webp", alt: "Home: bullish and bearish candlesticks, indicators, quiz, reversal and continuation charts", kind: "feature", width: 375, height: 811 },
    { src: "/projects/candlestick-expo-dark/04-bullish-patterns.webp", alt: "Bullish candlestick list: hammer, engulfing, piercing line and more", kind: "feature", width: 375, height: 811 },
    { src: "/projects/candlestick-expo-dark/05-quiz.webp", alt: "Pattern quiz with the right answer marked", kind: "feature", width: 375, height: 811 },
    { src: "/projects/candlestick-expo-dark/06-progress.webp", alt: "Progress by course", kind: "feature", width: 375, height: 811 },
    { src: "/projects/candlestick-expo-dark/07-settings.webp", alt: "Settings: progress, language, rate, share and privacy policy", kind: "feature", width: 375, height: 811 },
  ],
  "moneytracker": [
    { src: "/projects/moneytracker/01-start.webp", alt: "Start screen: Money tracker App", kind: "onboarding", width: 390, height: 844 },
    { src: "/projects/moneytracker/02-onboarding-1.webp", alt: "Onboarding: gain total control of your money", kind: "onboarding", width: 375, height: 811 },
    { src: "/projects/moneytracker/03-onboarding-2.webp", alt: "Onboarding: know where your money goes", kind: "onboarding", width: 375, height: 811 },
    { src: "/projects/moneytracker/04-home.webp", alt: "Home: account balance, income and expenses, spend frequency and recent transactions", kind: "feature", width: 375, height: 811 },
    { src: "/projects/moneytracker/05-transactions.webp", alt: "Transactions grouped by day", kind: "feature", width: 375, height: 811 },
    { src: "/projects/moneytracker/06-financial-report.webp", alt: "Financial report: expenses by category", kind: "feature", width: 375, height: 811 },
    { src: "/projects/moneytracker/07-new-expense.webp", alt: "New expense: amount, category, description, date, attachment and repeat", kind: "feature", width: 375, height: 811 },
    { src: "/projects/moneytracker/08-transaction-detail.webp", alt: "Transaction detail with its attachment", kind: "feature", width: 375, height: 811 },
  ],
  "password-manager": [
    { src: "/projects/password-manager/01-onboarding-1.webp", alt: "Onboarding: manage all passwords, offline on the device", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/password-manager/02-onboarding-2.webp", alt: "Onboarding: enable biometric login", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/password-manager/03-onboarding-3.webp", alt: "Onboarding: lock your files", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/password-manager/04-onboarding-4.webp", alt: "Onboarding: save your cards", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/password-manager/05-home.webp", alt: "Home: search, browser, mobile app and payment vaults, and recently used", kind: "feature", width: 375, height: 811 },
    { src: "/projects/password-manager/06-vaults.webp", alt: "My vaults with all, recent, favourite and last-edit filters", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/password-manager/07-browser-vault.webp", alt: "Browser vault: saved site logins", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/password-manager/08-new-vault.webp", alt: "New vault: category, site, user name, password, two-factor code and tags", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/password-manager/09-settings.webp", alt: "Settings: master password, biometric unlock, security timeout and encrypted export", kind: "feature", width: 720, height: 1558 },
  ],
  "photo-video-resizer": [
    { src: "/projects/photo-video-resizer/01-dashboard.webp", alt: "Dashboard: resize, compress, convert and video compress", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/photo-video-resizer/02-resize.webp", alt: "Resize with crop guides", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/photo-video-resizer/03-resize-presets.webp", alt: "Resize presets by percentage and by social network", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/photo-video-resizer/04-compress.webp", alt: "Compress images: small, medium, large or a custom file size", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/photo-video-resizer/05-video-tools.webp", alt: "Video tools: compress, convert, trim, crop, speed and extract audio", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/photo-video-resizer/06-trim.webp", alt: "Trim or cut a video on the timeline", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/photo-video-resizer/07-share.webp", alt: "Ready to share, straight to social apps", kind: "feature", width: 720, height: 1558 },
  ],
  "auto-clicker": [
    { src: "/projects/auto-clicker/01-splash.webp", alt: "Splash screen", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/auto-clicker/02-onboarding-1.webp", alt: "Onboarding: extremely fast, ultra-high-speed clicking", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/auto-clicker/03-onboarding-2.webp", alt: "Onboarding: multiple click modes", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/auto-clicker/04-onboarding-3.webp", alt: "Onboarding: autostart inside a chosen app", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/auto-clicker/05-home.webp", alt: "Home: single and multi target modes, and settings", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/auto-clicker/06-single-target.webp", alt: "Single target: click interval and stop conditions", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/auto-clicker/07-instructions.webp", alt: "Instructions for the floating control bar", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/auto-clicker/08-common-settings.webp", alt: "Common settings: target size and control bar size", kind: "feature", width: 720, height: 1558 },
  ],
  "worldclock": [
    { src: "/projects/worldclock/01-home.webp", alt: "Home: local time, world clocks and the time difference", kind: "feature", width: 390, height: 844 },
    { src: "/projects/worldclock/02-time-zones.webp", alt: "Time zones grouped by region", kind: "feature", width: 390, height: 844 },
    { src: "/projects/worldclock/03-compare.webp", alt: "Compare time zones against a home city", kind: "feature", width: 390, height: 844 },
    { src: "/projects/worldclock/04-world-map.webp", alt: "World map view of saved cities", kind: "feature", width: 390, height: 844 },
    { src: "/projects/worldclock/05-alarms.webp", alt: "Alarms: countdown to the next alarm, then the alarm list", kind: "feature", width: 390, height: 844 },
    { src: "/projects/worldclock/06-edit-alarm.webp", alt: "Edit alarm with a dial picker", kind: "feature", width: 390, height: 844 },
    { src: "/projects/worldclock/07-stopwatch.webp", alt: "Stopwatch with laps", kind: "feature", width: 390, height: 844 },
    { src: "/projects/worldclock/08-timer.webp", alt: "Timer with presets", kind: "feature", width: 390, height: 844 },
  ],
  "lovejoy": [
    { src: "/projects/lovejoy/01-welcome.webp", alt: "Welcome: Couple joy, the companion app for couples", kind: "onboarding", width: 375, height: 811 },
    { src: "/projects/lovejoy/02-name.webp", alt: "Onboarding: what's your name?", kind: "onboarding", width: 375, height: 811 },
    { src: "/projects/lovejoy/03-age.webp", alt: "Onboarding: what's your age?", kind: "onboarding", width: 375, height: 811 },
    { src: "/projects/lovejoy/04-connect-partner.webp", alt: "Connect with your partner by sharing a code", kind: "onboarding", width: 720, height: 1558 },
    { src: "/projects/lovejoy/05-home.webp", alt: "Home: free daily conversation, invite your partner and recommended games", kind: "feature", width: 375, height: 811 },
    { src: "/projects/lovejoy/06-games.webp", alt: "Questions and games: categories, daily conversation and topics", kind: "feature", width: 375, height: 811 },
    { src: "/projects/lovejoy/07-this-or-that.webp", alt: "This or that? Pick one of two photos", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/lovejoy/08-memories.webp", alt: "Your memories: a shared photo grid", kind: "feature", width: 720, height: 1558 },
    { src: "/projects/lovejoy/09-result.webp", alt: "Result: answer similarity between the two partners", kind: "feature", width: 720, height: 1558 },
  ],
  "tictactoe": [
    { src: "/projects/tictactoe/01-how-to-play.webp", alt: "How to play: classic XO rules, then Gobbler's small, medium and large pieces", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/tictactoe/02-home.webp", alt: "Home: play, play online, how to play, and games played, won and win rate", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/tictactoe/03-mode-gobbler.webp", alt: "Mode picker on Gobbler, where bigger pieces gobble smaller ones, with first move and robot level", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/tictactoe/04-mode-6x6.webp", alt: "Classic 6×6 mode: get 4 in a row to win", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/tictactoe/05-mode-gobbler-pro.webp", alt: "Gobbler Pro mode: win with small, medium and large in a row", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/tictactoe/06-win.webp", alt: "A Gobbler game won against the robot", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/tictactoe/07-trophies.webp", alt: "Trophies: level, XP and the trophy cabinet", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/tictactoe/08-profile.webp", alt: "Profile: level, stats, nickname and avatar", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/tictactoe/09-play-online.webp", alt: "Play online: host a private room or join with a code", kind: "feature", width: 720, height: 1404 },
  ],
  "contacts-app-v1": [
    { src: "/projects/contacts-app-v1/01-welcome.webp", alt: "Welcome: your people, one tap away, with no account, no uploads and no ads", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v1/02-permission.webp", alt: "Asks for contacts access and explains what it does with it", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v1/03-people.webp", alt: "People: an A to Z list with a call button on every row", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v1/04-contact.webp", alt: "Contact card: call, message, WhatsApp and email, plus a keep-in-touch reminder", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v1/05-dialpad.webp", alt: "Dialpad", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v1/06-conference.webp", alt: "Conference: save groups you call together", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v1/07-organize.webp", alt: "Organize: duplicates, incomplete contacts, vCard import and export, labels and blocked numbers", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v1/08-settings.webp", alt: "Settings: theme, pure black, list density, name format and sorting", kind: "feature", width: 720, height: 1404 },
  ],
  "contacts-app-v3": [
    { src: "/projects/contacts-app-v3/01-welcome.webp", alt: "Welcome: calls and favourites, a keypad that finds people, group calls, and everything stays on the phone", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v3/02-phone-app.webp", alt: "Make Contacts your phone app", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v3/03-calls.webp", alt: "Calls: favourites, then recents with all and missed", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v3/04-contacts.webp", alt: "Contacts: an A to Z list with a side index", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v3/05-keypad.webp", alt: "Keypad", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v3/06-groups.webp", alt: "Groups you call together", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v3/07-group.webp", alt: "A group: start a group call and set the calling order", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v3/08-contact.webp", alt: "Contact card: call, message, video and mail, then numbers, email and a reminder", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v3/09-settings.webp", alt: "Settings: theme, accent colour, default phone app, blocked numbers and reminders", kind: "feature", width: 720, height: 1404 },
  ],
  "message-app-v2": [
    { src: "/projects/message-app-v2/02-intro-schedule.webp", alt: "Intro: schedule messages", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/03-intro-themes.webp", alt: "Intro: make it yours with chat themes", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/04-permissions.webp", alt: "A few permissions: SMS, contacts and phone, each with what it is for", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/05-inbox.webp", alt: "Inbox: all, personal, work and group filters, unread markers and a read-only sender", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/06-chat.webp", alt: "A conversation with sent ticks, day headers, translate and attachments", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/07-group.webp", alt: "A group conversation", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/08-contacts.webp", alt: "Contacts: an A to Z list with a side index", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/09-menu.webp", alt: "Side menu: group chats, favourites, archived, scheduled, shared media, blocked and personalize", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/10-accent.webp", alt: "Accent colour: solid and gradient themes with a live preview", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/message-app-v2/11-settings.webp", alt: "Settings: notifications, personalize, default SMS app, blocked, archived and scheduled", kind: "feature", width: 720, height: 1404 },
  ],
  "contacts-app-v2": [
    { src: "/projects/contacts-app-v2/01-welcome.webp", alt: "Welcome: your people, one tap away, with no account and nothing leaving the phone", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/02-permission.webp", alt: "Asks for contacts access and says the contacts stay on the device", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/03-phone-app.webp", alt: "Make Contacts your phone app: a dialpad that searches, call history, call screens and blocking", kind: "onboarding", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/04-people.webp", alt: "People: favourites on top, then an A to Z list with a side index", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/05-contact.webp", alt: "Contact card: call, message, WhatsApp and email, then numbers, email and a reminder", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/06-dialpad.webp", alt: "Dialpad that finds contacts as you type", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/07-conference.webp", alt: "Conference: save the people you call together and merge them into one call", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/08-organize.webp", alt: "Organize: duplicates, incomplete contacts, vCard import and export, labels and blocked numbers", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/09-menu.webp", alt: "Side menu: new contact, favourites, dialpad, blocked numbers and clean-up tools", kind: "feature", width: 720, height: 1404 },
    { src: "/projects/contacts-app-v2/10-settings.webp", alt: "Settings: theme, sorting, what shows under the name, phone, reminders and where new contacts are saved", kind: "feature", width: 720, height: 1404 },
  ],
} satisfies Record<string, AppScreen[]>;
