# Handmatig testscript — Roosterkompas (iOS + Android)

Gebruik dit script per platform in **Expo Go**, met een zelfgebouwde **Android-APK** of met de **iPhone-IPA** (GitHub Actions + Sideloadly/AltStore, zie [SIDELOADLY.md](./SIDELOADLY.md)). Vink af wat werkt en noteer afwijkingen. De app is één Expo-codebase; de kernfeatures en Nederlandse UX horen op beide platforms gelijk te zijn.

## 0. Voorbereiden

### 0A. Technische controle (beide platforms)

- [ ] `npm ci` is zonder fouten uitgevoerd.
- [ ] `npm run typecheck` is schoon.
- [ ] `npm test` slaagt (domeinlogica, OAuth-callbacks, live mappers en HTML-opschoning).
- [ ] `npx expo-doctor` geeft geen problemen.
- [ ] `npm run bundle:ios` maakt een bundel in `dist/ios`.
- [ ] `npm run bundle:android` maakt een bundel in `dist/android`.
- [ ] `npx expo start` draait zonder fouten.

### 0B. iOS

- [ ] Expo Go uit de App Store opent de app via de QR-code.
- [ ] Eerste start toont demo-data zonder account.
- [ ] Onderin staan vier tabs: Vandaag, Cijfers, Huiswerk, Rooster.
- [ ] Getest op een iPhone met iOS 16.4 of nieuwer (ontworpen voor iPhone).

### 0C. Android

- [ ] Expo Go uit de Play Store opent de app via de QR-code of `npx expo start --android`.
- [ ] Eerste start toont demo-data zonder account.
- [ ] Onderin staan vier tabs: Vandaag, Cijfers, Huiswerk, Rooster.
- [ ] Getest op Android 13 of nieuwer (voor de meldingspermissie) en op een smaller toestel.
- [ ] Statusbalk, gesture-navigatiebalk en schermhoeken overlappen de inhoud niet.

### 0D. Zelfstandige Android-APK

- [ ] Een zelfgebouwde APK (zie [README.md](./README.md), sectie Android) staat op het toestel.
- [ ] Installeren via **Bestanden → Downloads** lukt; zo nodig is "Onbekende apps installeren" toegestaan.
- [ ] De app start **zonder Expo Go en zonder Metro-server** en toont direct demo-data.
- [ ] De app verschijnt als **Roosterkompas** met het kompas-kalendericoon in de launcher.
- [ ] Meldingen, agenda, thema en de gekozen interface-stijl werken in deze zelfstandige build.
- [ ] Na geforceerd stoppen en heropenen zijn instellingen en gegevens bewaard gebleven.

### 0E. Zelfstandige iPhone-IPA (GitHub Actions + Sideloadly)

- [ ] De workflow **iOS unsigned IPA** is op GitHub zonder fouten afgerond.
- [ ] Het artifact `roosterkompas-unsigned-ipa` is gedownload en uitgepakt tot `Roosterkompas-1.0.0-1-unsigned.ipa`.
- [ ] De workflow-log toont bundel-ID `com.roosterkompas.app`, versie `1.0.0` en build `1`.
- [ ] De workflow-log bevestigt dat er geen `aps-environment`-entitlement in de build zit.
- [ ] Sideloadly (of AltStore) heeft de IPA met de gratis Apple-ID ondertekend en op de iPhone geïnstalleerd.
- [ ] **Ontwikkelaarsmodus** staat aan en de ontwikkelaar-app is vertrouwd in **VPN en apparaatbeheer**.
- [ ] De app start **zonder Expo Go en zonder Metro-server** en toont direct demo-data.
- [ ] De app verschijnt als **Roosterkompas** met het juiste icoon op het beginscherm.
- [ ] Meldingen (lokaal), agenda, thema en de gekozen interface-stijl werken in deze zelfstandige build.
- [ ] Na geforceerd stoppen en heropenen zijn instellingen en gegevens bewaard gebleven.
- [ ] Na opnieuw ondertekenen in Sideloadly (zelfde bundle, app niet verwijderd) zijn de gegevens bewaard gebleven.
- [ ] De app weigert na ongeveer 7 dagen zoals verwacht; opnieuw ondertekenen lost dit op.

## 1. Vandaag

- [ ] De begroeting past bij het tijdstip (ochtend/middag/avond).
- [ ] De focuskaart toont de eerstvolgende les met tijd, lokaal en docent.
- [ ] Aantal open taken en wijzigingen klopt met de rest van de app.
- [ ] De toetsstatistiek toont de eerstvolgende toets of "geen toets".
- [ ] Tik op de focuskaart → Rooster opent.
- [ ] Tik op "Alles" bij Huiswerk → Huiswerktab opent.
- [ ] Tik op de toetskaart → toetsdetail opent.
- [ ] Pull-to-refresh werkt (iOS: trekken; Android: trekken met de juiste accentkleur).

## 2. Rooster

- [ ] De weekstrip toont ma–vr met de juiste datums en weeknummer.
- [ ] Vorige/volgende week werkt; "naar vandaag" verschijnt buiten de huidige week.
- [ ] Vandaag heeft de huidige dag gemarkeerd.
- [ ] Uitval is rood doorgestreept met badge "Uitval".
- [ ] Lokaalwijziging toont "Gewijzigd", het nieuwe lokaal en "was …".
- [ ] Tik op een les → actieblad met "Uitval melden" en "Lokaal wijzigen".
- [ ] Lokaal wijzigen past de les direct aan.
- [ ] iOS: lokaal wijzigen gebruikt het native invoerveld van iOS.
- [ ] Android: lokaal wijzigen opent een modal met "Nieuw lokaal"; opslaan past de les aan.
- [ ] Android: tikken buiten de modal of op "Annuleer" sluit zonder wijziging.
- [ ] **Simuleer** → bevestigen → melding verschijnt (na toestemming).
- [ ] Tik op de melding → Rooster opent op de juiste dag.
- [ ] De wijziging blijft staan na het herstarten van de app.
- [ ] Tik op "Terug naar vandaag" als een andere dag actief is.

## 3. Cijfers

- [ ] Het gewogen gemiddelde bovenaan klopt met de vakken.
- [ ] "Onder doel" telt de vakken met een gemiddelde onder hun doel.
- [ ] Tik op Wiskunde A → vakdetail.
- [ ] De trendgrafiek toont de cijfers op volgorde.
- [ ] Het doelcijfer is te verslepen en blijft bewaard na herstart.
- [ ] Het benodigde cijfer voor het komende proefwerk klopt (6,6 bij het standaarddoel).
- [ ] De wat-als-slider past het nieuwe gemiddelde direct aan.
- [ ] De cijferlijst toont omschrijving, soort, weging en datum.
- [ ] Tab "Toetsen" toont aankomende toetsen met voortgangsring.
- [ ] Tik op een toets → toetsdetail.

## 4. Toetsdetail

- [ ] Titel, vak, datum, tijd en weging kloppen.
- [ ] De voortgangsring loopt mee met afgevinkte stof.
- [ ] Een onderdeel afvinken geeft haptische feedback en blijft bewaard.
- [ ] "Alles" vinkt de hele studiewijzer af; "Reset" maakt alles weer open.
- [ ] "Herinner me" vraagt toestemming en plant een melding.
- [ ] De knop verandert in "Herinnering verwijderen"; verwijderen werkt.
- [ ] De cijferberekening en link naar het vak kloppen.
- [ ] Bij een toets die al begonnen is, verschijnt een nette melding in plaats van een crash.
- [ ] De geplande toetsherinnering komt op tijd aan op zowel iOS als Android.

## 5. Huiswerk

- [ ] Groepen "Te laat", "Vandaag", "Morgen", "Deze week" en "Later" kloppen.
- [ ] Een taak afvinken verplaatst hem naar "Afgerond" (na "Toon").
- [ ] Afvinken blijft bewaard na herstart.
- [ ] Agendaknopje vraagt om agenda-toegang.
- [ ] Na toestemming verschijnt de afspraak in de agenda-app met titel, tijd en notitie.
- [ ] De notitie in de agenda bevat **leesbare tekst**: geen `<p>`, `<br>` of `&amp;`-achtige HTML-tags, ook niet bij live Magister-opdrachten met een rijke omschrijving.
- [ ] iOS: de afspraak staat in Agenda (iCloud/Op mijn iPhone of een andere schrijfbare agenda).
- [ ] Android: de afspraak staat in Google Agenda of de gekozen agenda-app.
- [ ] De afspraak heeft een duidelijke begin- en eindtijd en herinneringen **1 dag** en **1 uur** vooraf.
- [ ] Werkt ook als de standaardagenda alleen-lezen is: de app kiest een andere schrijfbare agenda.
- [ ] Zonder schrijfbare agenda verschijnt "Geen schrijfbare agenda" met uitleg en een knop naar Instellingen.
- [ ] Nogmaals op het agendaknopje → bevestigen → afspraak verdwijnt uit de agenda.
- [ ] Zonder agenda-toegang verschijnt een duidelijke uitleg met link naar Instellingen.
- [ ] De agenda-foutmelding noemt op Android de juiste route (Instellingen › Apps › Roosterkompas › Machtigingen).

## 6. Plan mijn week

- [ ] Openen vanuit Huiswerk toont een voorstel met datum, tijd en duur.
- [ ] Het studievenster aanpassen herberekent het voorstel.
- [ ] "Weekend meenemen" verandert het voorstel.
- [ ] Een blok uitvinken verlaagt het aantal en de totale studieduur.
- [ ] "Zet N blokken in agenda" schrijft alle geselecteerde blokken weg.
- [ ] Elk blok heeft een zichtbare titel, vak, begin- en eindtijd en herinneringen 1 dag en 1 uur vooraf.
- [ ] Bij een alleen-lezen standaardagenda kiest de app automatisch een schrijfbare agenda.
- [ ] Bij een fout halverwege verschijnt "Deels gelukt" met het aantal toegevoegde blokken.
- [ ] Daarna staat het huiswerk als "Agenda" gemarkeerd en verschijnt het niet opnieuw in het voorstel.
- [ ] Niet-passende taken staan onder "Niet ingepland".
- [ ] Zonder open huiswerk verschijnt een lege staat.
- [ ] Op Android schuift de modal netjes omhoog en blijft de inhoud bereikbaar met het toetsenbord open.

## 7. ELO en klassieke zijbalk

- [ ] **Instellingen → Weergave → Interface-stijl** biedt "Modern (tabs)" en "Klassiek (zijbalk)".
- [ ] Modern houdt de vier tabs onderaan; alle bestaande functies blijven werken.
- [ ] Klassiek verbergt de tab-balk en toont een blauwe zijbalk met het Roosterkompas-logo en oranje punt.
- [ ] De zijbalk bevat Vandaag, Agenda, Cijfers, ELO, Leermiddelen / Overig en Instellingen.
- [ ] Op de telefoon opent de zijbalk via het menuknopje linksboven.
- [ ] Op iOS opent ook een swipe vanaf de linkerrand de zijbalk.
- [ ] Op Android opent de zijbalk via het menuknopje; een swipe vanaf de rand mag door systeemgestures worden overgenomen.
- [ ] Op Android sluit de hardware-/gesture-back de zijbalk netjes in plaats van de app te verlaten.
- [ ] Op een breed scherm staat de zijbalk vast naast de inhoud.
- [ ] De gekozen interface-stijl blijft bewaard na het herstarten van de app.
- [ ] ELO → Opdrachten / Huiswerk toont open en afgeronde opdrachten plus huiswerk uit de agenda.
- [ ] Een ELO-opdracht aantikken opent een venster met de **volledige, leesbare omschrijving** (geen HTML-tags) en de knop **Sluit**.
- [ ] Bij een opdracht zonder omschrijving zegt het venster dat er geen omschrijving is meegegeven, in plaats van een leeg vlak.
- [ ] ELO → Studiewijzers / Toetsen toont studiewijzers, archiefstatus en aankomende toetsen.
- [ ] Een ELO-opdracht of studiewijzer openen vanuit de zijbalk werkt; de terugknop brengt je terug.
- [ ] In demo-modus zijn voorbeeldopdrachten en studiewijzers zichtbaar.
- [ ] In live-modus worden `/opdrachten` en `/studiewijzers` geprobeerd; een fout blokkeert de rest van de app niet.
- [ ] Leermiddelen / Overig toont je vakken, afwezigheid, examens en de link naar Instellingen.
- [ ] Dezelfde gegevens en acties werken in beide interface-stijlen.

## 8. Instellingen en meldingen

- [ ] Meldingen aanzetten geeft de systeemprompt; status verandert naar "Aan".
- [ ] iOS: "Open iPhone-instellingen" opent de app-instellingen.
- [ ] Android: "Open Android-instellingen" opent de app-instellingen.
- [ ] Android 13+: de meldingspermissie verschijnt en is daarna te beheren bij **Instellingen → Apps → Roosterkompas → Meldingen**.
- [ ] Android: het kanaal **Roosterwijzigingen** bestaat met hoge importantie, geluid en trillen.
- [ ] "Stuur een testmelding" toont direct een melding, ook op Android.
- [ ] Weergave wisselen tussen Systeem, Licht en Donker werkt direct.
- [ ] Interface-stijl wisselen tussen Modern en Klassiek werkt direct en blijft bewaard na herstart.
- [ ] Studietijden aanpassen werkt; een ongeldig venster (eind vóór begin) geeft uitleg.
- [ ] Weekend meenemen blijft bewaard.
- [ ] "Simuleer uitval" werkt vanuit Instellingen (alleen in demo-modus).
- [ ] "Reset demo" zet doelen, huiswerk, checklist en roosterwijzigingen terug.
- [ ] Agenda-afspraken blijven na reset bestaan (met waarschuwing vooraf).
- [ ] Versie en de actieve databron (Demo-data of Live via Magister) zijn zichtbaar.
- [ ] Extra onderdelen (ELO, Leermiddelen & overig) zijn bereikbaar vanuit Instellingen.

## 9. Live Magister-koppeling (optioneel)

- [ ] **Instellingen → Magister-koppeling** toont demo-data als standaard.
- [ ] **Live** kiezen zonder sessie opent automatisch de inlogpagina.
- [ ] Zoeken op minimaal twee letters toont Nederlandse scholen.
- [ ] Je schooldomein intypen (bijv. `jouwschool.magister.net`) toont de directe loginoptie.
- [ ] De WebView opent de echte Magister-login; inloggen met SSO en/of 2FA lukt.
- [ ] De WebView-login werkt ook op Android; cookies en de `m6loapp://`-terugkeer worden opgevangen.
- [ ] Na de terugkeer sluit de WebView, je naam en school verschijnen in Instellingen.
- [ ] Vandaag, Rooster, Huiswerk en Cijfers tonen je eigen gegevens; de footer zegt "Live via Magister".
- [ ] Wisselen tussen Demo-data en Live werkt zonder opnieuw in te loggen.
- [ ] "Ververs live-data" haalt nieuwe gegevens op.
- [ ] "Uitloggen" vraagt bevestiging, trekt het refresh-token in, wist de tokens en schakelt terug naar demo.
- [ ] App herstarten in live-modus: de sessie blijft geldig en data laadt zonder nieuwe login.
- [ ] Vliegtuigmodus tijdens live: offlinebanner, laatst opgeslagen data of demo-noodweergave, geen crash.
- [ ] Bij een verlopen of geweigerde sessie verschijnt automatisch de inlogpagina.
- [ ] Cijfers worden ook opgehaald als het schooljaar `Start`/`Einde` heet in plaats van `Begin`/`Einde`.
- [ ] Bij meerdere aanmeldingen wordt de hoofdaanmelding (`isHoofdAanmelding`) gebruikt.
- [ ] Als de eerste cijferroute faalt, probeert de app de leerlingen- en laatste-cijfers-route.
- [ ] Een leeg of geweigerd cijferantwoord toont een Nederlandse waarschuwing met endpoint/status in Cijfers en Instellingen.
- [ ] Een 403 op alleen cijfers of ELO logt je niet uit; rooster en huiswerk blijven zichtbaar.
- [ ] Cijfers met `Waarde`, `KolomKop`, `WerkInformatieOmschrijving` of `Vak.Afkorting`/`Vak.Naam` worden goed getoond.
- [ ] Controle: in AsyncStorage en logs staat geen access-, refresh- of id-token; alleen SecureStore (iOS Keychain / Android Keystore) bevat de sessie.

## 10. Offline en thema

- [ ] Vliegtuigmodus aan → de offlinebanner verschijnt.
- [ ] De laatst geladen data blijft zichtbaar.
- [ ] Afvinken en doelen aanpassen werkt offline.
- [ ] Na herstart in vliegtuigmodus opent de app met de laatst opgeslagen data.
- [ ] Vliegtuigmodus uit → banner verdwijnt en data ververst.
- [ ] Donker thema is leesbaar op alle schermen (Vandaag, Cijfers, Huiswerk, Rooster, detail, plan, instellingen).
- [ ] Android: het systeemthema (licht/donker) wordt direct gevolgd bij "Systeem".

## 11. Toegankelijkheid en performance

- [ ] iOS VoiceOver leest knoppen, checkboxes en lesrijen begrijpelijk voor.
- [ ] Android TalkBack leest knoppen, checkboxes en lesrijen begrijpelijk voor.
- [ ] Tikdoelen zijn minimaal ongeveer 44 pt / 48 dp.
- [ ] Dynamic Type (iOS) en lettergrootte (Android) breken de layout niet ernstig.
- [ ] Geen zichtbare haperingen bij tabwissels of openen van details.
- [ ] De app voelt snel aan; skeletons zijn kort zichtbaar bij de eerste start.

## 12. Android-specifiek

- [ ] Android 13+: bij de eerste melding verschijnt de `POST_NOTIFICATIONS`-prompt; weigeren geeft een nette uitleg met knop naar Instellingen.
- [ ] Een gesimuleerde lesuitval geeft een melding met titel, tijd en lokaal; tikken opent de juiste roosterdag.
- [ ] Een geplande toetsherinnering komt aan, ook als de app op de achtergrond staat.
- [ ] Het meldingskanaal **Roosterwijzigingen** is zichtbaar in de Android-instellingen en heeft geluid/trillen.
- [ ] Agenda-toegang (`READ_CALENDAR`/`WRITE_CALENDAR`) wordt gevraagd; een afspraak verschijnt in Google Agenda.
- [ ] Alleen-lezen agenda's worden overgeslagen; zonder schrijfbare agenda verschijnt de Android-uitleg.
- [ ] Lokaal wijzigen werkt via de Android-modal; geen crash door het ontbreken van `Alert.prompt`.
- [ ] Hardware-back sluit de lokaal-modal, de zijbalk en de plan-modal netjes.
- [ ] De app gebruikt edge-to-edge veilig: geen tekst onder de statusbalk of navigatiebalk.
- [ ] Het toetsenbord bedekt geen invoervelden in Instellingen, Plan en Lokaal wijzigen.
- [ ] Interface-stijl en thema blijven bewaard na geforceerd stoppen en opnieuw openen.
- [ ] Live login werkt in de Android WebView, inclusief SSO/2FA en de terugkeer naar de app.
- [ ] Na uitloggen bevatten AsyncStorage, logs en het toestel geen bruikbare tokens meer.

## 13. Eindoordeel

- [ ] Alle kernfeatures werken op iOS.
- [ ] Alle kernfeatures werken op Android.
- [ ] Geen crashes of rode foutschermen gezien.
- [ ] De app is klaar om te delen of uit te brengen.

Noteer hier je bevindingen per platform:

```
iOS:

Android:
```
