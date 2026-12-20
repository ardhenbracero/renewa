import SwiftUI
import WidgetKit

// Data written by the app (src/utils/widget.ts) into the shared App Group.
// Keep the key, group and field names in sync with that file.
let appGroup = "group.com.ardhen.renewa"
let snapshotKey = "widget:snapshot"

struct Renewal: Codable, Hashable {
  let id: Int
  let name: String
  let date: String  // YYYY-MM-DD
  let amount: String  // formatted by the app, e.g. "₱549"
  let color: String  // #RRGGBB
  let initials: String
  // Icon, drawn like ServiceLogo in the app (see src/utils/widget.ts).
  // Optional so a snapshot from an older app version still decodes.
  let logoKind: String?  // "glyph" | "svg" | "text" | "initials"
  let logoId: String?  // asset "logo_<id>" for glyph and svg
  let logoText: String?
  let logoFg: String?

  // One subscription can renew several times in the range (weekly plans)
  var uid: String { "\(id)-\(date)" }
  var day: Date { parseIsoDate(date) ?? .distantPast }
  var detailsURL: URL {
    URL(string: "renewa://subscription-details?id=\(id)") ?? URL(string: "renewa://")!
  }
}

// Vault totals, formatted by the app (small "Monthly" widget)
struct Totals: Codable {
  let monthly: String
  let yearly: String
  let active: Int
}

// Payment History grid for this year (buildHistory in src/utils/widget.ts)
struct HistoryPerson: Codable, Hashable {
  let name: String
  let initials: String
  let color: String  // #RRGGBB, colorForName in the app
  let months: [String]  // 12 entries: paid | unpaid | partial | pending | none
}

struct History: Codable {
  let year: Int
  let count: Int  // everyone tracked; `people` holds the first few
  let unpaidNow: Int  // people who still owe a share this cycle
  let people: [HistoryPerson]
}

struct Snapshot: Codable {
  let v: Int
  let totals: Totals?  // missing in snapshots from before the small widget
  let renewals: [Renewal]
  let history: History?  // missing before the Payment History widget
}

func loadSnapshot() -> Snapshot? {
  guard
    let json = UserDefaults(suiteName: appGroup)?.string(forKey: snapshotKey),
    let data = json.data(using: .utf8)
  else { return nil }
  return try? JSONDecoder().decode(Snapshot.self, from: data)
}

// Local midnight, never UTC (same rule as parseIsoDate in the app)
func parseIsoDate(_ iso: String) -> Date? {
  let parts = iso.prefix(10).split(separator: "-").compactMap { Int($0) }
  guard parts.count == 3 else { return nil }
  return Calendar.current.date(
    from: DateComponents(year: parts[0], month: parts[1], day: parts[2]))
}

// MARK: - Timeline

struct RenewaEntry: TimelineEntry {
  let date: Date
  let renewals: [Renewal]
  let totals: Totals?
  // false until the app has written data once (fresh install, before launch)
  let hasData: Bool

  var today: Date { Calendar.current.startOfDay(for: date) }

  func upcoming(_ limit: Int) -> [Renewal] {
    Array(renewals.filter { $0.day >= today }.prefix(limit))
  }

  // From today to the end of this month only ("Renews soon" list)
  func upcomingThisMonth(_ limit: Int) -> [Renewal] {
    let cal = Calendar.current
    return Array(
      renewals.filter {
        $0.day >= today && cal.isDate($0.day, equalTo: today, toGranularity: .month)
      }.prefix(limit))
  }

  var monthName: String {
    let f = DateFormatter()
    f.locale = Locale(identifier: "en_US")
    f.dateFormat = "MMMM"
    return f.string(from: today)
  }

  func daysUntil(_ r: Renewal) -> Int {
    Calendar.current.dateComponents([.day], from: today, to: r.day).day ?? 0
  }

  func whenText(_ r: Renewal) -> String {
    let days = daysUntil(r)
    if days <= 0 { return "Today" }
    if days == 1 { return "Tomorrow" }
    let f = DateFormatter()
    f.locale = Locale(identifier: "en_US")
    f.dateFormat = days < 7 ? "EEE" : "MMM d"
    return f.string(from: r.day)
  }
}

struct RenewaProvider: TimelineProvider {
  func placeholder(in context: Context) -> RenewaEntry {
    RenewaEntry(date: Date(), renewals: sampleRenewals(), totals: sampleTotals, hasData: true)
  }

  func getSnapshot(in context: Context, completion: @escaping (RenewaEntry) -> Void) {
    completion(entry(at: Date(), preview: context.isPreview))
  }

  // One entry now, then one at each of the next 7 midnights, so "Tomorrow"
  // and today's circle stay right even if the app isn't opened.
  func getTimeline(in context: Context, completion: @escaping (Timeline<RenewaEntry>) -> Void) {
    let cal = Calendar.current
    let start = cal.startOfDay(for: Date())
    var entries = [entry(at: Date(), preview: false)]
    for i in 1...7 {
      if let d = cal.date(byAdding: .day, value: i, to: start) {
        entries.append(entry(at: d, preview: false))
      }
    }
    completion(Timeline(entries: entries, policy: .atEnd))
  }

  private func entry(at date: Date, preview: Bool) -> RenewaEntry {
    if let snap = loadSnapshot(), !(preview && snap.renewals.isEmpty) {
      return RenewaEntry(date: date, renewals: snap.renewals, totals: snap.totals, hasData: true)
    }
    // Widget gallery before any data: show an example
    if preview {
      return RenewaEntry(date: date, renewals: sampleRenewals(), totals: sampleTotals, hasData: true)
    }
    return RenewaEntry(date: date, renewals: [], totals: nil, hasData: false)
  }
}

// Example data for the widget gallery only
let sampleTotals = Totals(monthly: "₱2,392", yearly: "₱28,704", active: 4)

func sampleRenewals() -> [Renewal] {
  let cal = Calendar.current
  let today = cal.startOfDay(for: Date())
  func iso(_ offset: Int) -> String {
    let d = cal.date(byAdding: .day, value: offset, to: today) ?? today
    let c = cal.dateComponents([.year, .month, .day], from: d)
    return String(format: "%04d-%02d-%02d", c.year ?? 2026, c.month ?? 1, c.day ?? 1)
  }
  return [
    Renewal(id: 0, name: "Music", date: iso(1), amount: "₱194", color: "#1DB954", initials: "MU", logoKind: "initials", logoId: nil, logoText: nil, logoFg: nil),
    Renewal(id: 0, name: "Streaming", date: iso(3), amount: "₱549", color: "#E50914", initials: "ST", logoKind: "initials", logoId: nil, logoText: nil, logoFg: nil),
    Renewal(id: 0, name: "Cloud storage", date: iso(6), amount: "₱149", color: "#3693F3", initials: "CS", logoKind: "initials", logoId: nil, logoText: nil, logoFg: nil),
    Renewal(id: 0, name: "Gym", date: iso(12), amount: "₱1,500", color: "#F59E0B", initials: "GY", logoKind: "initials", logoId: nil, logoText: nil, logoFg: nil),
  ]
}
