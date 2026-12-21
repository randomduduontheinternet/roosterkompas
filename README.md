# Roosterkompas

Een overzichtelijke, Nederlandstalige schoolapp voor **iPhone en Android**: je rooster, huiswerk, cijfers, toetsen en planning op één plek. De app werkt standaard volledig met realistische **demo-data** en kan optioneel je eigen **Magister-account** koppelen via een onofficiële live-koppeling.

> **Let op:** Roosterkompas is een onafhankelijk hobbyproject. Het is **geen officiële Magister-app** en is niet verbonden aan Magister, je school of de leverancier van je schoolsysteem. "Magister" wordt in deze repository alleen gebruikt om de optionele koppeling met die schoolomgeving aan te duiden.

---

## Wat kan de app?

- **Vandaag** — focuskaart met de volgende les, huiswerk dat vandaag af moet, de eerstvolgende toets en het aantal roosterwijzigingen.
- **Rooster** — weekoverzicht met duidelijke markering van uitval en lokaalwijzigingen, plus een simuleer-knop om lokale meldingen te testen.
- **Huiswerk** — taken gegroepeerd op te laat, vandaag, morgen, deze week en later; afvinken en met één tik in je agenda zetten.
- **Cijfers** — gewogen gemiddelde per vak, persoonlijk doelcijfer, trendgrafiek, benodigd cijfer voor de volgende toets en een wat-als-simulator.
- **Toetsen en studiewijzers** — afteller, checklist met voortgang en een lokale herinnering per toets.
- **ELO** — opdrachten, huiswerk, studiewijzers en toetsen; in live-modus worden waar mogelijk je eigen Magister-opdrachten en studiewijzers opgehaald.
- **Weekplanning** — de app stelt studiemomenten voor op basis van je rooster, deadlines en studievenster; jij kiest welke blokken in je agenda komen.
- **Agenda** — huiswerk en studieblokken als echte agenda-afspraken met herinneringen (1 dag en 1 uur vooraf). Alleen-lezen agenda's worden overgeslagen.
- **Meldingen** — lokale meldingen bij roosterwijzigingen en toetsherinneringen. Op Android via het kanaal **Roosterwijzigingen**.
- **Offline cache** — de laatst opgehaalde gegevens en je lokale wijzigingen blijven zichtbaar zonder internet.
- **Licht/donker thema** — volgt standaard je toestel en is handmatig te wisselen.
- **Demo-data** — realistische, fictieve voorbeeldgegevens zonder account of school; jaartallen en datums schuiven mee met de huidige datum.

Alles is in het Nederlands, tijden zijn 24-uurs en cijfers gebruiken één decimaal met een komma.

---

## Twee interface-stijlen

Je kiest de stijl bij **Instellingen → Weergave → Interface-stijl**. Beide stijlen tonen dezelfde gegevens en acties.

| Stijl | Beschrijving |
|---|---|
| **Modern (tabs)** | De standaardweergave met een tab-balk onderaan: Vandaag, Cijfers, Huiswerk en Rooster. |
| **Klassiek (zijbalk)** | Een blauwe zijbalk met ELO, geïnspireerd op de bekende Magister-indeling. Op de telefoon open je het menu linksboven of met een swipe vanaf de linkerrand (op iOS). Op brede schermen staat de zijbalk vast naast de inhoud. |

Je keuze wordt lokaal onthouden.

---

## Demo-modus en live-modus

### Demo (standaard)

Bij de eerste start draait de app volledig op demo-data. Je hebt geen account, school of internet nodig. Cijfers, huiswerk, toetsen, studiewijzers en roosterwijzigingen zijn fictieve voorbeelden. Wat je afvinkt, aanpast of als doelcijfer instelt, wordt lokaal op je toestel bewaard. Via **Instellingen → Reset demo** zet je doelen, planning en roosterwijzigingen terug.

### Live via Magister (optioneel)

1. Open **Instellingen → Magister-koppeling**.
2. Zet de schakelaar op **Live**. Zonder geldige sessie opent de inlogpagina.
3. Zoek je school of typ je schooldomein, bijvoorbeeld `jouwschool.magister.net`.
4. Log in op de beveiligde pagina van je school (SSO en/of 2FA). **Je wachtwoord komt nooit in Roosterkompas terecht**; de app vangt alleen de beveiligde terugkeer met een tijdelijke autorisatiecode op.
5. Na het inloggen haalt de app je eigen rooster, huiswerk, cijfers en waar beschikbaar ELO-gegevens op. De app ververst ongeveer elke twee minuten en verlengt je sessie automatisch.
6. Met **Uitloggen** wordt je refresh-token ingetrokken, worden de opgeslagen tokens van je toestel gewist en schakelt de app terug naar demo-data.

**Hoe de koppeling technisch werkt:** Magister heeft geen publieke API. De app gebruikt dezelfde OAuth-flow als de officiële Magister-mobielapp (`client_id M6LOAPP`, PKCE, redirect `m6loapp://oauth2redirect/`) rechtstreeks vanaf je toestel. Omdat alleen die redirect wordt geaccepteerd, verloopt de login via een **in-app WebView** in plaats van de systeembrowser.

**Foutafhandeling:**

- Access- en refresh-tokens worden single-flight vernieuwd, zodat gelijktijdige verzoeken elkaars eenmalige refresh-token niet ongeldig maken.
- Bij een verlopen of geweigerde sessie (401 of afgewezen refresh) wist de app de sessie en vraagt ze opnieuw om in te loggen.
- Een 403 op alleen cijfers of ELO logt je niet uit; de rest van de app blijft werken.
- Bij een tijdelijke netwerk- of serverfout toont de app de laatst opgeslagen live-data met de melding dat het om een noodweergave gaat, of valt ze terug op demo-data. Je kunt altijd handmatig terugschakelen naar **Demo**.

> **Eerlijk voorbehoud:** de live-koppeling is onofficieel en kan zonder waarschuwing breken als Magister iets wijzigt. Werkt je school met een afwijkende login of worden bepaalde onderdelen niet geleverd, dan blijft demo-data gewoon bruikbaar. Gebruik je eigen account op eigen risico en houd rekening met de voorwaarden van je school.

Meer over gegevensverwerking lees je in [PRIVACY.md](./PRIVACY.md).

---

## Vereisten

- **Node.js 22 LTS** (of nieuwer) en npm.
- Voor ontwikkelen en testen in **Expo Go**: de nieuwste Expo Go uit de App Store of Play Store.
- Voor een zelfstandige **iPhone-build**: een GitHub-account, een Windows- of macOS-computer met Sideloadly of AltStore en een (gratis) Apple ID. Zie [SIDELOADLY.md](./SIDELOADLY.md).
- Voor een zelfstandige **Android-build**: Android Studio/Android SDK en een recente JDK (het project is gebouwd met JDK 21), of een Expo/EAS-account voor een cloudbuild.
- Ontworpen voor **iPhone** (iOS 16.4 of nieuwer) en **Android** (Android 13 of nieuwer aangeraden vanwege de meldingspermissie). Tablets worden niet specifiek ondersteund.

---

## Lokaal starten

```bash
git clone https://github.com/randomduduontheinternet/roosterkompas.git
cd roosterkompas
npm ci
npm start
```

Scan de QR-code met **Expo Go** (iOS: Camera-app; Android: Expo Go → Scan QR-code), of start direct op een aangesloten toestel/emulator:

```bash
npm run android
npm run ios      # alleen op macOS
```

Werkt de QR-code niet? Controleer of computer en telefoon op hetzelfde netwerk zitten, sta Node/Expo toe in de firewall of gebruik `npx expo start --tunnel`.

---

## Controleren en testen

```bash
npm run typecheck      # TypeScript strict controleren
npm test               # unit-tests (domeinlogica, OAuth, live mappers, HTML-opschoning)
npx expo-doctor        # Expo-configuratie en dependency-versies controleren
npm run bundle:ios     # productiebundel voor iOS in dist/ios
npm run bundle:android # productiebundel voor Android in dist/android
npm run lint           # ESLint (er staan nog bestaande meldingen open)
```

Een uitgebreid handmatig testscript voor beide platforms staat in [TESTSCRIPT.md](./TESTSCRIPT.md).

---

## Installatie op iPhone (unsigned IPA via GitHub Actions)

Een IPA voor een fysieke iPhone moet ondertekend zijn. Zonder Mac en zonder betaald Apple Developer Program kan dat met deze gratis route:

1. **GitHub Actions** bouwt op een gratis macOS-runner een niet-ondertekende IPA met [`.github/workflows/ios-unsigned-ipa.yml`](./.github/workflows/ios-unsigned-ipa.yml).
2. **Sideloadly** (of **AltStore**) ondertekent die IPA met je gratis Apple-ID en installeert hem op je iPhone.

De volledige stap-voor-stap uitleg, inclusief het opnieuw ondertekenen na 7 dagen en probleemoplossing, staat in **[SIDELOADLY.md](./SIDELOADLY.md)**.

Kort samengevat:

1. Push je repository naar GitHub (public of private).
2. Ga naar **Actions → iOS unsigned IPA → Run workflow**. Kies bij **Runner-label** `xcode-27` (standaard) en start de run.
3. Download na afloop het artifact `roosterkompas-unsigned-ipa` en pak de zip uit. Je krijgt een bestand als `Roosterkompas-1.0.0-1-unsigned.ipa`.
4. Onderteken en installeer de IPA met Sideloadly of AltStore en je gratis Apple ID.

| Onderdeel | Waarde |
|---|---|
| Weergavenaam | `Roosterkompas` |
| Bundle-ID | `com.roosterkompas.app` |
| Versie / build | `1.0.0` / build `1` (uit `app.json`) |
| Architectuur | `arm64` (iphoneos, geen simulator) |
| Ondertekening | Geen; jij ondertekent met je eigen Apple-ID |
| Geldigheid | **7 dagen** per ondertekening met een gratis Apple-ID |
| Kosten | Gratis; GitHub Actions-macOS-runners tellen 10× mee voor je gratis minuten |

> Een IPA zonder ondertekening kan **niet** rechtstreeks op een iPhone worden geïnstalleerd. Na 7 dagen moet je opnieuw ondertekenen; je app-gegevens blijven daarbij bewaard zolang je de app niet verwijdert. Een gratis Apple ID staat maximaal 3 zelfondertekende apps tegelijk toe. De workflow controleert onder meer het bundel-ID, de versie en dat er geen `aps-environment`-entitlement in de build zit (dat kan een gratis Apple ID niet ondertekenen).

### Betaalde route (Apple Developer Program)

Met een betaald Apple Developer Program (99 USD per jaar) kun je TestFlight of de App Store gebruiken en hoef je niet wekelijks opnieuw te ondertekenen. De EAS-profielen staan klaar in [`eas.json`](./eas.json). De repository bevat bewust **geen** persoonlijke EAS-`owner` of `projectId`; koppel je eigen project eenmalig:

```bash
npx eas-cli@latest init
npx eas-cli@latest build --platform ios --profile preview
```

---

## Installatie en build op Android

De repository bevat **geen** vooraf gebouwde APK's of andere build-artefacten; die staan in `.gitignore`. Je bouwt zelf een APK, lokaal of via EAS.

### Optie A — Cloudbuild met EAS

```bash
npx eas-cli@latest init
npx eas-cli@latest build --platform android --profile preview
```

Het profiel `preview` levert een intern te distribueren APK. EAS bewaart je keystore desgewenst in je eigen Expo-account; kies bij de eerste build voor het genereren van een nieuwe keystore.

### Optie B — Lokaal bouwen (Android Studio/SDK + JDK 21)

```bash
npm ci
npx expo prebuild --platform android --clean --no-install
npx expo run:android          # debug-build direct op toestel/emulator
```

Voor een **release-APK** heb je een eigen release-keystore nodig. Bewaar die veilig en commit hem nooit (`.gitignore` sluit `*.keystore`, `*.jks` en `keystore.properties` uit):

```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore release.keystore -alias roosterkompas \
  -keyalg RSA -keysize 2048 -validity 10000
```

Bewaar de keystore **buiten** de gegenereerde `android/`-map (die kan bij een volgende `expo prebuild --clean` worden weggegooid) en commit hem nooit. Maak bijvoorbeeld `android/keystore.properties` (staat in `.gitignore`) met:

```properties
storeFile=../../release.keystore
storePassword=JOUW-WACHTWOORD
keyAlias=roosterkompas
keyPassword=JOUW-WACHTWOORD
```

en verwijs in `android/app/build.gradle` vanuit `android { signingConfigs { release { ... } } buildTypes { release { signingConfig signingConfigs.release } } }` naar die properties. Het gegenereerde `android/`-project wordt niet in git bewaard; `app.json` blijft de bron van waarheid en na een `--clean` prebuild pas je de signing-config opnieuw toe (of laat EAS de keystore beheren). Bouw daarna:

```bash
cd android
./gradlew assembleRelease              # Windows: gradlew.bat assembleRelease
# optioneel alleen arm64:
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

De APK verschijnt in `android/app/build/outputs/apk/release/app-release.apk`. Installeer hem op je toestel via **Bestanden → Downloads** en sta zo nodig installatie van onbekende apps toe.

> Let op de Android-configuratie in `app.json`: package `com.roosterkompas.app`, `versionCode: 1`, permissies voor meldingen en agenda, `allowBackup: false` en `enableRemoteNotifications: false`. De app gebruikt alleen lokale meldingen.

---

## Configuratie en projectstructuur

- `app.json` — app-identiteit (`Roosterkompas`, slug/scheme `roosterkompas`, bundle/package `com.roosterkompas.app`), versie/buildnummer, permissieteksten, plugins en `enableRemoteNotifications: false`.
- `eas.json` — EAS-profielen (`preview`, `simulator`, `production`), zonder persoonlijke accountgegevens.
- `.github/workflows/ios-unsigned-ipa.yml` — handmatig te starten iOS-build voor een niet-ondertekende IPA.
- `assets/images/` — app-iconen en splash, gegenereerd met `scripts/generate-icons.ps1`.
- `src/app/` — Expo Router-routes: `(tabs)` (Vandaag, Cijfers, Huiswerk, Rooster), `elo`, `overig`, `vak/[id]`, `toets/[id]`, `inloggen`, `plan`, `instellingen`.
- `src/auth/` — OAuth/PKCE, SecureStore-opslag, sessie en refresh.
- `src/domain/` — pure TypeScript: cijfers, datums, planner en rooster.
- `src/data/` — querylaag, demo-bron en live Magister-adapter.
- `src/services/` — lokale meldingen en agenda.
- `src/store/` — persistente Zustand-store (voorkeuren, doelen, planning).
- `src/providers/`, `src/hooks/`, `src/components/`, `src/theme/`, `src/utils/`.
- `PRIVACY.md`, `SIDELOADLY.md`, `TESTSCRIPT.md`, `LICENSE`.

De domeinlaag is puur TypeScript zonder React of Expo. De datalaag kiest tussen twee bronnen met dezelfde interface: `fetchSchoolSnapshot` (demo) en `fetchLiveSchoolSnapshot` (live). De UI merkt daar niets van.

---

## Demo uitproberen

1. **Simuleer uitval** — ga naar **Rooster** en tik op **Simuleer**, of gebruik **Instellingen → Lesuitval simuleren**. Geef meldingen toestemming en je ziet direct een lokale melding. Tik erop om de juiste roosterdag te openen.
2. **Benodigd cijfer** — open **Cijfers → Wiskunde A**. Sleep het doelcijfer en de wat-als-slider; het benodigde cijfer voor het proefwerk rekent live mee.
3. **Huiswerk in agenda** — open **Huiswerk** en tik op het agendaknopje naast een taak. Geef agenda-toegang en controleer de afspraak in Agenda (iOS) of Google Agenda (Android).
4. **Week plannen** — tik op **Plan mijn week**, pas het studievenster aan en zet geselecteerde blokken in één keer in je agenda.
5. **Toets** — open **Cijfers → Toetsen → Proefwerk H3 + H4**. Vink stof af en zet een herinnering.
6. **Lokaal wijzigen** — tik op een les en kies **Lokaal wijzigen**. iOS gebruikt het native invoerveld; Android opent een eigen modal.
7. **Offline** — zet vliegtuigmodus aan. De app blijft de laatste data en je afvinkingen tonen.
8. **Reset** — **Instellingen → Reset demo** zet doelen, planning en roosterwijzigingen terug. Agenda-afspraken blijven staan.

---

## Bekende beperkingen

- **Live Magister is onofficieel.** Magister heeft geen publieke API; de gebruikte mobiele OAuth-flow kan zonder waarschuwing wijzigen. De login loopt via een in-app WebView omdat alleen de redirect van de officiële app wordt geaccepteerd.
- **Niet alle schoolonderdelen zijn live beschikbaar.** Afwezigheid, examens en losse leermiddelen worden niet via de koppeling opgehaald; ELO-opdrachten en studiewijzers alleen voor zover de endpoints die leveren. In demo-modus zijn hiervoor voorbeeldgegevens zichtbaar.
- **Alleen lokale meldingen.** De app verstuurt geen pushmeldingen via een server. Wijzigingen worden gedetecteerd wanneer de app data ververst (ongeveer elke twee minuten zolang de app actief is); bij een gesloten app ontvang je geen nieuwe meldingen. Remote push vereist een eigen backend en (op iOS) een betaald Apple Developer-account.
- **Agenda is lokaal.** Verwijder je een afspraak handmatig in je agenda-app, dan blijft de app hem als gepland markeren. Op Android kiest de app de eerste schrijfbare agenda; op iOS bij voorkeur de standaardagenda.
- **Gratis Apple ID:** de app verloopt na 7 dagen en moet opnieuw worden ondertekend; maximaal 3 zelfondertekende apps tegelijk; geen TestFlight of App Store.
- **Geen Play Store- of App Store-release.** Een release-keystore voor Android en een betaald Apple Developer-account zijn nodig voor distributie via de stores.
- **Platformtests:** de build is technisch gecontroleerd (typecheck, tests, bundels), maar functionele runtime-tests op echte toestellen blijven handwerk. Gebruik [TESTSCRIPT.md](./TESTSCRIPT.md).
- **Tablets:** iOS-tabletondersteuning staat uit (`supportsTablet: false`); de indeling is op telefoons gericht.
- **ESLint:** `npm run lint` is beschikbaar, maar er staan nog bestaande meldingen open in de codebasis.

---

## Privacy en beveiliging

- **Tokens alleen in SecureStore:** access-, refresh- en id-tokens staan versleuteld in de iOS Keychain of Android Keystore (`expo-secure-store`, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`). Ze komen nooit in AsyncStorage of logs.
- **Geen wachtwoordopslag:** je logt in op de beveiligde pagina van Magister; de app ziet en bewaart je wachtwoord nooit.
- **Geen eigen server of tracking:** live-verzoeken gaan rechtstreeks van je toestel naar Magister. Er is geen analytics, advertentie- of crashmeldingsdienst en er worden geen gegevens naar de ontwikkelaar verstuurd.
- **Lokaal opgeslagen:** demo-voorkeuren, doelen, planning, caches en (in live-modus) een snapshot van je rooster, huiswerk en cijfers staan in AsyncStorage op je toestel. `allowBackup` staat op Android uit.
- **Uitloggen** trekt het refresh-token in, wist de sessie en verwijdert live-caches.
- **Meldingen en agenda** worden lokaal aangemaakt op je toestel.

De volledige uitleg staat in [PRIVACY.md](./PRIVACY.md).

---

## Licentie

Dit project is uitgebracht onder de **MIT-licentie**. Zie [LICENSE](./LICENSE).

"Magister" is een merk van de betreffende leverancier. Roosterkompas is niet gelieerd aan of goedgekeurd door Magister of een school.
