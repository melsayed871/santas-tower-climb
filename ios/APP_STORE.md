# Putting Santa's Tower Climb on the App Store

Everything the app needs is in this `ios` folder. Open `SantaClimb.xcodeproj` in Xcode.
The game files come from the folder above (`index.html` and the icons). The app copies them in every
time it builds, so the app and the website always have the same game.

## 1. One-time setup (your part)

1. Join the **Apple Developer Program** at https://developer.apple.com/programs/ ($99 a year).
   Apple can take a day or two to approve a new membership.
2. In Xcode: **Settings → Accounts → +** and sign in with the same Apple ID.
3. Open `SantaClimb.xcodeproj`, click the **SantaClimb** target, then **Signing & Capabilities**.
   Pick your team under **Team**. Xcode makes the certificates for you.
4. If Xcode says the bundle ID is taken, change `com.melsayed871.santastowerclimb` to something unique
   (for example add your initials at the end).

## 2. Create the app in App Store Connect

Go to https://appstoreconnect.apple.com → **Apps → + → New App**:

| Field | What to enter |
|---|---|
| Platform | iOS |
| Name | Santa's Tower Climb (if taken, try "Santa's Tower Climb: Elf Escape") |
| Primary language | English (U.S.) |
| Bundle ID | com.melsayed871.santastowerclimb (or the one you changed it to) |
| SKU | santastowerclimb1 |

## 3. Store listing text (copy and paste)

**Subtitle** (max 30 characters):
Climb, jump & beat the elves!

**Promotional text** (max 170 characters):
Help Santa climb the icy tower before Christmas! Swipe to jump, grab gifts, blast naughty elves with candy canes and call the reindeer sleigh.

**Description:**
Christmas is in trouble! Help Santa climb the giant icy tower before the night is over.

• Slide your finger to run and swipe up to jump. The faster Santa runs, the higher he jumps.
• Chain big jumps across many floors for huge combo points.
• Collect gifts to win back lives.
• Watch out for the grumpy elves! Five hits and Santa is out. Stomp them, or grab a Candy Cane Blaster and Santa knocks them off automatically for 10 seconds.
• Grab glowing power-ups: Star Shield, Super Jump, Gift Magnet, Time Freeze and Extra Life.
• Swipe up five times fast to call the reindeer sleigh and fly up 15 floors!
• Swipe up ten times fast to ride the Santa Rocket for 10 seconds!
• Every 20 jumps charge a Turbo Jump: tap for one giant leap.
• Every so often a shower of gifts, lives and candy canes falls from the sky.
• Three levels: Easy, Medium and Hard. Can you beat your best score on each?

No ads. No in-app purchases. No sign-in. Plays offline.

**Keywords** (max 100 characters):
santa,christmas,climb,jump,tower,elves,xmas,platformer,arcade,reindeer,gifts,holiday,snow

**Category:** Games → Arcade (secondary: Games → Family)

**Support URL:** https://melsayed871.github.io/santas-tower-climb/support.html
**Privacy Policy URL:** https://melsayed871.github.io/santas-tower-climb/privacy.html

**App Privacy** questionnaire: choose **"No, we do not collect data from this app."**

**Age rating:** answer "None" to every question. The elves are only knocked off the tower (cartoon, no violence or blood).
That gives a 4+ rating.

**Price:** Free (or pick a price tier).

## 4. Screenshots

App Store Connect needs iPhone screenshots for the 6.9-inch size (1320 × 2868, or 1290 × 2796).
Run the app in the iPhone 17 Pro Max simulator (or newer), play a little, and press **Cmd+S** to save a screenshot.
3 to 5 screenshots are enough: the start screen, Santa climbing, the sleigh ride, the gift shower and a candy cane hit.

## 5. Upload and submit

1. In Xcode, choose **Any iOS Device (arm64)** at the top.
2. **Product → Archive**. When it finishes, the Organizer opens.
3. Click **Distribute App → App Store Connect → Upload**.
4. After 10–30 minutes the build shows up in App Store Connect under **TestFlight**.
   You can install it on your own iPhone with the TestFlight app to try it first.
5. In the app's page, pick that build, fill in everything above, and click **Add for Review**.
6. Apple usually reviews within 1–3 days.

## Updating the game later

Change the game (`index.html` in the folder above), then in Xcode raise **Version** (for example 1.1)
or **Build** by one, archive and upload again.
