# Roosterkompas op je iPhone zetten (gratis route)

Deze route gebruikt twee gratis hulpmiddelen:

1. **GitHub Actions** bouwt op een gratis macOS-machine een *niet-ondertekende* IPA.
2. **Sideloadly** (of **AltStore**) ondertekent die IPA met jouw gratis Apple ID en zet hem op je iPhone.

> **Belangrijk:** de app werkt daarna **7 dagen**. Daarna moet je hem opnieuw ondertekenen. Dit is een beperking van een gratis Apple ID, niet van de app. Je Apple ID, wachtwoord en 2FA-code blijven lokaal op je computer; ze worden niet in deze repository of in GitHub opgeslagen.

---

## Deel 1 — Eenmalig: GitHub-repository en workflow

De workflow staat klaar in [`.github/workflows/ios-unsigned-ipa.yml`](./.github/workflows/ios-unsigned-ipa.yml).

### 1A. Repository op GitHub zetten

Heb je de code al in een GitHub-repository (public of private), ga dan direct naar **1B**. Anders maak je eerst een eigen repository aan:

**Via de browser:**

1. Ga naar [github.com/new](https://github.com/new).
2. Kies een eigen repositorynaam en bepaal of de repository **Public** of **Private** is. Maak hem aan **zonder** README, .gitignore of licentie.
3. Voer in de map van je project uit (vul je eigen GitHub-gebruikersnaam en repositorynaam in):

   ```bash
   git config user.name "Jouw Naam"
   git config user.email "jouw-github-email@example.com"
   git remote add origin https://github.com/JOUW-GEBRUIKERSNAAM/JOUW-REPO-NAAM.git
   git add .
   git commit -m "Roosterkompas met iOS IPA-workflow"
   git push -u origin master
   ```

   Git Credential Manager opent bij de push een browservenster om met je GitHub-account in te loggen. Lukt dat niet, gebruik dan je GitHub-gebruikersnaam en een **Personal Access Token** als wachtwoord (via **GitHub → Settings → Developer settings → Personal access tokens**). In de browser kun je ook een bestaande repository forken en de workflow in je eigen fork starten.

**Met GitHub CLI:**

```bash
gh auth login
git config user.name "Jouw Naam"
git config user.email "jouw-github-email@example.com"
gh repo create JOUW-REPO-NAAM --private --source . --push
```

> Gebruik je een publieke repository? De workflow bevat geen persoonlijke gegevens. Controleer wel altijd zelf of je eigen commits, issues en artifact-instellingen niets gevoeligs bevatten.

### 1B. De IPA laten bouwen

1. Open je repository op GitHub.
2. Ga naar **Actions → iOS unsigned IPA → Run workflow**.
3. Kies bij **Runner-label** de optie `xcode-27` (standaard) en klik op **Run workflow**.
4. Wacht ongeveer **15–30 minuten**. De eerste keer duurt het langer omdat alle native dependencies worden gecompileerd.
5. Open de groene run en download onderaan bij **Artifacts** het bestand `roosterkompas-unsigned-ipa.zip`.
6. Pak de zip uit. Je houdt een bestand over als `Roosterkompas-1.0.0-1-unsigned.ipa` (het versienummer en buildnummer komen uit `app.json`).

De workflow controleert zelf het bundel-ID (`com.roosterkompas.app`), de versie, de minimale iOS-versie, de `arm64`-architectuur en dat er geen `aps-environment`-entitlement in de build zit. Bij een fout stopt de build en zie je in de log welke stap misging.

### Als de run na ~15 minuten op "cancelled" springt

Dan was er geen macOS-runner vrij. Dat is een bekende capaciteitsstoring bij GitHub; de job heeft dan **geen stap uitgevoerd en geen minuten verbruikt**. Je hoeft niets te wijzigen: start gewoon opnieuw via **Run workflow** en kies in het keuzemenu eventueel een ander label:

| Label | Wat het is | Opmerking |
|---|---|---|
| `xcode-27` | macOS 27, Xcode 27.1 (iOS 27.1 SDK) | Standaard, nieuwste image |
| `macos-26` | macOS 26, Xcode 26.4–26.6 | Vaak drukbezocht |
| `macos-latest` | Zelfde als `macos-26` | Wisselt mee met GitHubs "latest" |

Alle drie hebben **Xcode 26.4 of nieuwer**, wat Expo SDK 58 vereist. `macos-15` is **geen** optie: dat image heeft maximaal Xcode 26.3 en kan deze app niet compileren.

> **GitHub-limiet:** een gratis account krijgt 2.000 Actions-minuten per maand. macOS-runners tellen **10×**, dus één build kost ongeveer 150–300 van die minuten. Meestal kun je 6–10 keer bouwen voordat de maandlimiet bereikt is. De workflow start alleen via **Run workflow**, niet bij elke push.

---

## Deel 2 — Eenmalig: Sideloadly en Apple-stuurprogramma's

1. Installeer **Apple Devices** uit de Microsoft Store. Op oudere Windows-versies gebruik je **iTunes** van [apple.com/itunes](https://www.apple.com/itunes/). Dit levert de USB-stuurprogramma's voor je iPhone.
2. Download **Sideloadly** van [sideloadly.io](https://sideloadly.io) en installeer het.
3. Sluit je iPhone met een **originele of gecertificeerde USB-kabel** aan. Ontgrendel de telefoon en tik op **Vertrouw deze computer**.
4. Controleer of Windows de iPhone ziet in **Deze pc** (of in Apple Devices).

> Download Sideloadly alleen van de officiële site. Er bestaan kopieën met advertenties of malware.

### Alternatief: AltStore

Op Windows of macOS kan het ook met **AltStore**:

1. Installeer **AltServer** van [altstore.io](https://altstore.io) en start het.
2. Sluit je iPhone aan en installeer AltStore op je toestel via AltServer.
3. Open AltStore op je iPhone, log in met je Apple ID en vertrouw het ontwikkelaarsprofiel zoals hieronder beschreven.
4. Zet de uitgepakte `.ipa` op je iPhone (bijvoorbeeld via Bestanden) of gebruik AltServer op de computer om de IPA te installeren.
5. AltStore kan de app via je eigen computer op hetzelfde wifi-netwerk automatisch opnieuw ondertekenen voordat de 7 dagen om zijn; je computer moet daarvoor aan staan.

---

## Deel 3 — De IPA ondertekenen en installeren (Sideloadly)

1. Open **Sideloadly**.
2. Sleep de `.ipa` naar het vak **IPA** (of klik op het IPA-icoon en kies het bestand).
3. Vul bij **Apple ID** je Apple-ID in.
4. Laat **Bundle ID** leeg; Sideloadly gebruikt `com.roosterkompas.app` uit de IPA.
5. Klik op **Start**.
6. Voer je Apple-wachtwoord en de **2FA-code** in als Sideloadly daarom vraagt. Gebruik je een app-specifiek wachtwoord, vul dat dan in plaats van je normale wachtwoord.
7. Wacht tot Sideloadly **Done** meldt. De app staat nu op je iPhone.

### Eerste keer openen

1. Open **Instellingen → Privacy en beveiliging → Ontwikkelaarsmodus** en zet **Ontwikkelaarsmodus** aan. Herstart je iPhone en bevestig.
2. Open **Instellingen → Algemeen → VPN en apparaatbeheer → Ontwikkelaar-app → [je Apple-ID] → Vertrouw**.
3. Start **Roosterkompas** vanaf je beginscherm.

> Op iOS 18 heet het menu **VPN en apparaatbeheer**. Zie je de optie niet, dan is de app nog niet geopend of is de ondertekening mislukt; draai Sideloadly opnieuw.

---

## Deel 4 — Na 7 dagen opnieuw ondertekenen

Na zeven dagen stopt de app met openen. Dit lost het op:

1. Start de GitHub-workflow opnieuw **of** gebruik de IPA die je al hebt.
2. Sluit de app op je iPhone (niet verwijderen).
3. Herhaal **Deel 3** in Sideloadly (of laat AltStore verversen). Sideloadly ondertekent dezelfde bundle opnieuw en **je gegevens blijven bewaard**.
4. Vertrouw de app zo nodig opnieuw in **VPN en apparaatbeheer**.

Verwijder de app niet als je je lokale voortgang wilt houden: bij verwijderen wist iOS de app-gegevens.

---

## Veelvoorkomende problemen

| Melding | Oorzaak en oplossing |
|---|---|
| `Unable to install "Roosterkompas"` | Meestal een verlopen of niet-vertrouwd certificaat. Herhaal Sideloadly en vertrouw de ontwikkelaar opnieuw. |
| `This app is not supported on this device` | De IPA is per ongeluk als simulator-build gebouwd. Gebruik de workflow in deze repository; die bouwt voor `iphoneos`. |
| `Maximum number of apps for free development profiles has been reached` | Een gratis Apple ID mag maximaal 3 zelfondertekende apps tegelijk hebben. Verwijder een andere app of wacht tot een oude app verloopt. |
| `The device is not connected` | Gebruik een andere kabel/poort, ontgrendel de iPhone en tik op **Vertrouw**. Herstart Apple Devices en Sideloadly. |
| `Invalid Apple ID or password` | Gebruik je volledige Apple-ID en, bij 2FA, een **app-specifiek wachtwoord**. |
| App opent kort en sluit weer | Ontwikkelaarsmodus staat uit, of de ondertekening is verlopen. Controleer **VPN en apparaatbeheer**. |
| `Bundle ID mismatch` | De IPA is niet opnieuw ondertekend. Laat het Bundle ID-veld in Sideloadly leeg. |
| Workflow stopt met een Xcode-fout | Controleer of je een runner met Xcode 26.4 of nieuwer koos (`xcode-27` of `macos-26`). |

---

## Wat deze route niet kan

- **Geen TestFlight of App Store.** Daarvoor is een betaald Apple Developer Program nodig.
- **Geen pushmeldingen op afstand.** Lokale meldingen (roosterwijzigingen, herinneringen) werken wel. De app-config staat daarom bewust op `enableRemoteNotifications: false`: een `aps-environment`-entitlement wordt door een gratis Apple ID niet ondersteund en zou de ondertekening laten mislukken. De workflow controleert dit vóór de build.
- **Geen installatie zonder computer.** Sideloadly heeft een Windows- of macOS-computer nodig; AltStore heeft AltServer op een computer op hetzelfde netwerk nodig.
- **Geen garantie op blijvende werking.** Apple kan regels voor gratis accounts aanpassen.
- **Geen Mac nodig, maar wel GitHub en een Apple-ID.**

Voor een blijvende installatie zonder wekelijkse herondertekening is een betaald Apple Developer Program de enige betrouwbare route; zie de EAS-profielen in [`eas.json`](./eas.json) en de uitleg in [README.md](./README.md).
