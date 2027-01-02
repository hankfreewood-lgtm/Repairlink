export default {
  name: "REPAIRLINK",
  tagline: "Reparaturaufträge, Kundenportal & QR-Status – alles an einem Ort.",
  icon: "bolt",
  look: "studio",
  currency: "EUR",
  storageKey: "repairlink-1",
  types: {
    workshop: {
      label: "Werkstatt", plural: "Werkstatt",
      fields: {
        name: { type: "text", label: "Werkstattname", required: true },
        accent: { type: "text", label: "Akzentfarbe (Hex)", placeholder: "#2563eb" },
        phone: { type: "text", label: "Telefon" },
        email: { type: "text", label: "E-Mail" },
        address: { type: "text", label: "Adresse" },
        logoText: { type: "text", label: "Logo-Kürzel" },
        hideBranding: { type: "checkbox", label: "REPAIRLINK-Branding im Portal ausblenden" },
      },
      sample: [{ name: "Muster Werkstatt GmbH", accent: "#2563eb", phone: "01234 / 567890", email: "service@muster-werkstatt.de", address: "Musterstraße 12, 12345 Musterstadt", logoText: "MW", hideBranding: false }],
    },
    customer: {
      label: "Kunde", plural: "Kunden",
      fields: {
        name: { type: "text", label: "Name", required: true, placeholder: "Max Mustermann" },
        phone: { type: "text", label: "Telefon" },
        email: { type: "text", label: "E-Mail" },
        address: { type: "text", label: "Adresse" },
        notes: { type: "longtext", label: "Notizen" },
      },
      sample: [
        { name: "Anna Schmidt", phone: "0171 2345678", email: "anna@example.de", address: "Lindenweg 3, 12345 Musterstadt" },
        { name: "Thomas Weber", phone: "0160 9876543", email: "thomas@example.de", address: "Bahnhofstr. 8, 12345 Musterstadt" },
        { name: "Sara Klein", phone: "0151 5551234", email: "sara@example.de", notes: "Bevorzugt Abholung nachmittags" },
        { name: "Jonas Braun", phone: "0176 4449876", email: "jonas@example.de", address: "Gartenallee 21, 12345 Musterstadt" },
      ],
    },
    repair: {
      label: "Reparatur", plural: "Reparaturen",
      fields: {
        nr: { type: "text", label: "Auftrags-Nr.", required: true },
        customer: { type: "text", label: "Kunde" },
        device: { type: "text", label: "Gerät" },
        brand: { type: "text", label: "Marke / Modell" },
        serial: { type: "text", label: "Seriennummer" },
        fault: { type: "longtext", label: "Fehlerbeschreibung" },
        accessories: { type: "text", label: "Zubehör" },
        status: { type: "select", label: "Status", options: ["Angenommen","In Diagnose","Kostenvoranschlag","Wartet auf Ersatzteil","In Reparatur","Abholbereit","Abgeschlossen","Storniert","Reparatur abgelehnt","Nicht reparierbar"], tones: ["blue","amber","violet","amber","violet","green","gray","red","red","red"], default: "Angenommen" },
        due: { type: "date", label: "Fällig / Rückgabe bis", default: "today" },
        created: { type: "date", label: "Annahme am", default: "today" },
        priceEstimate: { type: "money", label: "Kostenvoranschlag (€)" },
        priceFinal: { type: "money", label: "Endkosten (€)" },
        paid: { type: "checkbox", label: "Bezahlt" },
        internalNote: { type: "longtext", label: "Interne Notiz (nur Werkstatt)" },
        token: { type: "text", label: "Kundenlink-Token (Demo)" },
        tokenActive: { type: "checkbox", label: "Kundenlink aktiv" },
        history: { type: "longtext", label: "Statushistorie (JSON)" },
      },
      sample: [
        { nr: "RL-2027-001", customer: "Anna Schmidt", device: "Smartphone", brand: "Samsung Galaxy S23", serial: "SN-881122", fault: "Display gesprungen, Touch reagiert nicht mehr", accessories: "Hülle, Ladekabel", status: "In Reparatur", due: "today+2", created: "today-2", priceEstimate: 189, internalNote: "Originaldisplay bestellt", tokenActive: true },
        { nr: "RL-2027-002", customer: "Thomas Weber", device: "Laptop", brand: "Lenovo ThinkPad T14", fault: "Akku lädt nicht, Lüfter laut", accessories: "Netzteil", status: "Wartet auf Ersatzteil", due: "today+4", created: "today-3", priceEstimate: 120, tokenActive: true },
        { nr: "RL-2027-003", customer: "Sara Klein", device: "Waschmaschine", brand: "Bosch WDU8", fault: "Pumpt nicht ab, Fehler E18", status: "In Diagnose", due: "today+1", created: "today-1", tokenActive: true },
        { nr: "RL-2027-004", customer: "Jonas Braun", device: "Kaffeemaschine", brand: "De'Longhi Magnifica", fault: "Kein Wasserfluss, Entkalkung nötig", status: "Abholbereit", due: "today", created: "today-5", priceEstimate: 85, priceFinal: 79, tokenActive: true },
        { nr: "RL-2027-005", customer: "Anna Schmidt", device: "Tablet", brand: "Apple iPad 10", fault: "Ladebuchse defekt", status: "Angenommen", due: "today+3", created: "today", tokenActive: true },
        { nr: "RL-2027-006", customer: "Thomas Weber", device: "Fernseher", brand: "LG OLED C3", fault: "Kein Bild, Ton vorhanden", status: "Kostenvoranschlag", due: "today+2", created: "today-4", priceEstimate: 340, tokenActive: true },
      ],
    },
    part: {
      label: "Ersatzteil", plural: "Ersatzteile",
      fields: {
        name: { type: "text", label: "Bezeichnung", required: true },
        stock: { type: "number", label: "Bestand", min: 0 },
        cost: { type: "money", label: "Kosten (€)" },
        supplier: { type: "text", label: "Lieferant" },
      },
      sample: [
        { name: "Samsung Galaxy S23 Display", stock: 2, cost: 149, supplier: "PartsDirect" },
        { name: "Laptop-Akku ThinkPad T14", stock: 0, cost: 65, supplier: "TechParts" },
        { name: "Waschmaschinen-Laugenpumpe", stock: 5, cost: 28, supplier: "PartsDirect" },
      ],
    },
  },
  screens: [
    { name: "Dashboard", icon: "home", title: "Dashboard", intro: "Was ist heute wichtig? Aktive Reparaturen, überfällige Aufträge und letzte Aktivitäten.", blocks: [
      { block: "dashboard" },
    ]},
    { name: "Reparaturen", icon: "list", title: "Reparaturen", intro: "Alle Aufträge mit Suche, Filter und Status. Klicke auf einen Auftrag für Details, Statuswechsel und Kundenlink.", blocks: [
      { block: "repairBoard" },
    ]},
    { name: "Kunden", icon: "user", title: "Kunden", intro: "Stammdaten deiner Kunden. Beim Anlegen einer Reparatur kannst du bestehende Kunden auswählen.", blocks: [
      { block: "list", type: "customer", title: "Kundenverwaltung", show: ["phone","email","address"], sort: "name", search: true, empty: "Noch keine Kunden. Lege oben deinen ersten Kunden an." },
    ]},
    { name: "Kundenportal", icon: "chart", title: "Kundenportal & Branding", intro: "Sicherer Kundenlink, QR-Code und White Label. Das ist die Vorschau, was deine Kunden sehen.", blocks: [
      { block: "portalAdmin" },
    ]},
    { name: "Auswertung", icon: "money", title: "Auswertung & Ersatzteile", intro: "Statusverteilung, Umsatz und Ersatzteilbestand.", blocks: [
      { block: "stats", type: "repair", items: [
        { label: "Alle Reparaturen", calc: "count" },
        { label: "Aktiv", calc: "count", where: { status: ["Angenommen","In Diagnose","Kostenvoranschlag","Wartet auf Ersatzteil","In Reparatur"] } },
        { label: "Abholbereit", calc: "count", where: { status: "Abholbereit" } },
        { label: "Umsatz (Endkosten)", calc: "sum", field: "priceFinal" },
      ]},
      { block: "chart", type: "repair", title: "Reparaturen pro Status", by: "status", half: true },
      { block: "chart", type: "repair", title: "Reparaturen nach Annahme-Monat", by: "created", per: "month", last: 6, half: true },
      { block: "list", type: "part", title: "Ersatzteile", show: ["stock","cost","supplier"], sort: "name", search: true, filters: [], total: "cost", empty: "Noch keine Ersatzteile." },
    ]},
  ],
};