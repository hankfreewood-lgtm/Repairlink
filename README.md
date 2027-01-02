# REPAIRLINK – Arbeitsstand

Webbasierte Werkstattsoftware (Multi-Tenant-SaaS geplant, lokal als Browser-App lauffähig).
Daten bleiben aktuell im Browser (localStorage). Für den echten Multi-Tenant-Betrieb
ist Firebase (Auth, Firestore, Hosting, Cloud Functions) vorgesehen – siehe Checkliste unten.

## Was in dieser Version läuft (lokal)
- Dashboard: aktive Reparaturen, heute fällig / überfällig, abholbereit, Umsatz, „Heute wichtig“, letzte Aktivitäten
- Kundenverwaltung: anlegen, bearbeiten, löschen, suchen
- Reparaturen: Erstellungs-Wizard (Kunde → Gerät → Fehler → Zubehör → Speichern), automatische Auftrags-Nr. (RL-JAHR-###), Suche/Filter/Sortierung, Detaildialog, Bearbeiten
- Statussystem: Angenommen → In Diagnose → Kostenvoranschlag → Wartet auf Ersatzteil → In Reparatur → Abholbereit → Abgeschlossen, plus Storniert / Reparatur abgelehnt / Nicht reparierbar. Jede Änderung wird in eine unveränderliche Historie geschrieben.
- Kundenportal: sicherer Link pro Reparatur (`#/portal/<token>`), Fortschrittsbalken, Schritt-Anzeige, freigegebener Verlauf, letzte Aktualisierung, Kosten. Interne Notizen werden nie gezeigt. Link kopieren / erneuern / deaktivieren.
- QR-Code: Anzeige pro Reparatur, Download als SVG, QR auf dem druckbaren Annahmebeleg
- White Label: Werkstattname, Logo-Kürzel, Akzentfarbe, Telefon/E-Mail/Adresse im Portal; REPAIRLINK-Branding ausblendbar
- Annahmebeleg: Druckansicht mit Workshopdaten, Gerät, Fehler und Portal-Link
- Auswertung: Statusverteilung, Reparaturen pro Monat, Umsatz; Ersatzteilliste mit Bestand/Kosten
- Überfällig wird automatisch markiert

## Bewusst (noch) simuliert / offen
- Multi-Tenant-Trennung, Login/Register/Passwort-Reset, Firestore Security Rules: Firebase-Schicht fehlt lokal – Token-Hash wird bereits beim Erstellen/Erneuern gespeichert, serverseitige Prüfung steht aus
- E-Mail-Benachrichtigungen, Fotos, Unterschrift: geplant (Phase 4)
- Mitarbeiterrollen, eigene Domains, CSV-Export, Erinnerungen: geplant (Phase 5)
- Preise: Free (≤5 aktive Reparaturen) / Pro 9,99 € / Jahr 99 € / Einrichtungsservice 29 € – als Hypothesen zu testen (Phase 6)
- QR-Code ist eine lokale Demo-Grafik aus dem Link (deterministisch) – für Produktion durch echte QR-Library ersetzen

## Checkliste (Kurzstatus)
Phase 1 Fundament: Projektstruktur lokal ✓ · Firebase/GitHub Actions offen
Phase 2 Kern-MVP: Kunden/Reparaturen/Status/Dashboard ✓ lokal · Login offen (Firebase)
Phase 3 Portal & White Label: Link/QR/Branding/Portal ✓ lokal
Phase 4 Fotos/Kosten/Benachrichtigung: Kosten + Beleg ✓ · Fotos/E-Mail offen
Phase 5 Erweitert: Ersatzteile + Auswertung Basis ✓ · Rollen/Domains/Export offen
Phase 6 Pilot & Monetarisierung: offen

## Start
Öffne `public/index.html` im Freecode-Browser oder einen Static-Server auf `public/`.