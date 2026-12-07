/* =====================================================================
   TRAINING TRACKER ROSTER — edit names here.
   This is a separate copy from the Callout Tracker's roster.js.

   Each member needs a unique "id". Keep an id the same when you edit
   that person's name, so saved selections stay attached to them.

   Excluded: Lt. Henry (D-1).
   Sgt. Eric Smith (D-24) is listed under "command" (shown as "Team Sergeant")
   at the top of the list.
   Blue Team roles follow Keenan's confirmed list (Mulvaney = Assistant
   Team Leader, Lewis = Operator, Voss = Operator), not the older org chart.
   ===================================================================== */

window.ROSTER = {
  command: [
    { id: "c01", name: "Sgt. Eric Smith",       unit: "D-24", role: "Team Sergeant" }
  ],

  blue: [
    { id: "b01", name: "Sgt. Matt Barth",       unit: "D-14", role: "Team Leader" },
    { id: "b02", name: "Sgt. Keenan Mulvaney",  unit: "D-13", role: "Assistant Team Leader" },
    { id: "b03", name: "Ofc. Ian Lewis",        unit: "D-9",  role: "Operator" },
    { id: "b04", name: "Ofc. Seth McMillan",    unit: "D-8",  role: "Medic" },
    { id: "b05", name: "Ofc. Jacob Thelen",     unit: "D-18", role: "Breacher TL" },
    { id: "b06", name: "Ofc. Brandon Otts",     unit: "K-15", role: "Tactical K9" },
    { id: "b07", name: "Sgt. Brent Pelkey",     unit: "D-5",  role: "Sniper ATL" },
    { id: "b08", name: "Sgt. Bryan Bonahoom",   unit: "D-23", role: "Sniper" },
    { id: "b09", name: "Ofc. Tomas Franjul",    unit: "D-6",  role: "Sniper" },
    { id: "b10", name: "Ofc. Matt Choate",      unit: "D-3",  role: "Sniper" },
    { id: "b11", name: "Ofc. Jordan Varak",     unit: "D-15", role: "Breacher" },
    { id: "b12", name: "Ofc. Chris Voss",       unit: "D-21", role: "Operator" }
  ],

  /* RED TEAM — from the APD SWAT org chart. Fritzel and Sohm confirmed as
     Operators by Keenan, 12/6/2026. */
  red: [
    { id: "r01", name: "Sgt. Jon Butler",        unit: "D-19", role: "Team Leader" },
    { id: "r02", name: "Det. Marcos Weinrick",   unit: "D-11", role: "Assistant Team Leader" },
    { id: "r03", name: "Ofc. Lars Tulip",        unit: "K-12", role: "Tactical K9" },
    { id: "r04", name: "Sgt. Keo Fujimoto",      unit: "D-12", role: "Sniper" },
    { id: "r05", name: "Ofc. Mitchel Veenstra",  unit: "D-20", role: "Sniper TL" },
    { id: "r06", name: "Ofc. Mischa Carlson",    unit: "D-10", role: "Sniper" },
    { id: "r08", name: "Sgt. Taylor Webster",    unit: "D-22", role: "Sniper" },
    { id: "r09", name: "Ofc. Isaac Kimball",     unit: "D-17", role: "Sniper" },
    { id: "r10", name: "Ofc. Dalton Jones",      unit: "D-16", role: "Breacher" },
    { id: "r11", name: "Ofc. Luke Fritzel",      unit: "D-7",  role: "Operator" },
    { id: "r12", name: "Ofc. Phil Sohm",         unit: "D-4",  role: "Operator" }
  ]
};

/* =====================================================================
   TRAINING CHECKLIST ITEMS. Add a line to add an item.
   Keep each "id" unique and unchanged.

   daily: true  -> cleared by "End training day" (e.g. attendance).
   daily: false -> kept until you un-check it (e.g. a clearance).
   ===================================================================== */
window.TRAINING_ITEMS = [
  { id: "present", label: "Present at training", daily: true },
  { id: "rbt",     label: "Cleared for RBT",     daily: false }
];
