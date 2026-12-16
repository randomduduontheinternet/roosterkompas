# Privacyverklaring — Roosterkompas

Roosterkompas is een lokale app. De app heeft **geen eigen backend**, verstuurt geen gegevens naar de ontwikkelaar en gebruikt **geen analytics, advertenties of tracking**.

## Welke gegevens verwerkt de app?

### Demo-modus (standaard)

- Je voorkeuren (thema, interface-stijl, studievenster, doelcijfers, afgevinkt huiswerk, checklisten, gesimuleerde roosterwijzigingen) worden lokaal op je toestel opgeslagen.
- Er zijn geen persoonsgegevens nodig. De demo-gegevens zijn fictief.

### Live-modus (optioneel, Magister-koppeling)

Als je zelf een Magister-account koppelt, verwerkt de app op je toestel:

- **Tokens** (`access_token`, `refresh_token`, `id_token`) en de vervaltijd daarvan.
- **Accountgegevens** die Magister teruggeeft: je naam, eventueel je klas en schoolnaam, een intern persoon-ID en het API-adres van je school.
- **Schoolgegevens** die nodig zijn voor de app: je rooster, huiswerk, cijfers, toetsen, ELO-opdrachten en studiewijzers.

Deze gegevens worden rechtstreeks tussen je toestel en de servers van Magister uitgewisseld. Ze gaan niet via een server van de ontwikkelaar en worden niet met derden gedeeld.

## Waar worden gegevens opgeslagen?

| Gegeven | Opslag | Beveiliging |
|---|---|---|
| Access-, refresh- en id-token + accountmetadata | `expo-secure-store` | iOS Keychain / Android Keystore, alleen leesbaar wanneer het toestel ontgrendeld is (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`) |
| Laatst opgehaalde schoolgegevens (snapshot) en query-cache | AsyncStorage | Lokaal in de app-sandbox; geen tokens |
| Voorkeuren, doelen, planning en demo-wijzigingen | AsyncStorage | Lokaal in de app-sandbox |
| Toetsherinneringen | Lokale notificaties van het besturingssysteem | Lokaal op het toestel |
| Agenda-afspraken | Agenda-app op je toestel | Door het besturingssysteem beheerd |

- **Je wachtwoord wordt nooit door de app gezien of opgeslagen.** De login gebeurt in een ingebouwde WebView op de beveiligde pagina van Magister (`accounts.magister.net`). De app vangt alleen de terugkeer met een tijdelijke autorisatiecode op en wisselt die om voor tokens.
- **Geen tokens in AsyncStorage of logs.** Tokens komen uitsluitend in SecureStore terecht.
- **Android-back-up staat uit** (`allowBackup: false`), zodat app-gegevens niet automatisch naar een cloudback-up worden gestuurd.
- **Geen tracking of analytics.** De app bevat geen analysetools, advertentie-SDK's of crashrapportage naar externe partijen. Netwerkverzoeken gaan alleen naar Magister (en, bij gebruik van Expo Go of ontwikkeltools, naar je eigen ontwikkelserver).

## Bewaartermijn en verwijderen

- **Uitloggen** in de app trekt het refresh-token in bij Magister, verwijdert de tokens uit SecureStore, wist de live-caches en schakelt terug naar demo-modus.
- **App verwijderen** verwijdert alle lokaal opgeslagen gegevens (tokens, cache, instellingen) van je toestel. Agenda-afspraken die je zelf hebt toegevoegd blijven in je agenda-app staan tot je ze daar verwijdert.
- **Reset demo** in de instellingen zet doelen, planning en roosterwijzigingen terug; agenda-afspraken blijven bestaan.

## Toestemmingen

- **Meldingen** — alleen gebruikt voor lokale meldingen (roosterwijzigingen en toetsherinneringen). Er worden geen pushberichten via een server verstuurd. Je kunt meldingen op elk moment in de systeeminstellingen uitzetten.
- **Agenda** — alleen gebruikt om huiswerk en studieblokken als afspraak toe te voegen of te verwijderen wanneer jij daar opdracht toe geeft.

## Beveiliging en beperkingen

De live-koppeling gebruikt de onofficiële mobiele OAuth-flow van Magister en is niet officieel ondersteund. Bewaar je toestel veilig en gebruik een schermvergrendeling. De ontwikkelaar heeft geen toegang tot je tokens of schoolgegevens en kan ze niet voor je herstellen of inzien.

## Vragen en contact

Deze app heeft geen bedrijf of server achter zich. Vragen of meldingen over privacy kun je openbaar doen via de issue-tracker van de GitHub-repository waar je deze app vond. Plaats daar nooit je echte naam, school, tokens of andere persoonlijke gegevens.
