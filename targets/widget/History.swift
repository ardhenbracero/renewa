import SwiftUI
import WidgetKit

// Medium "Payment history" widget: who paid their Family Sharing share each
// month this year, like the Payment History screen. Names only, no amounts.

struct HistoryEntry: TimelineEntry {
  let date: Date
  let history: History?
  let hasData: Bool  // false until the app has written data once

  var currentMonth: Int { Calendar.current.component(.month, from: date) - 1 }
  var currentYear: Int { Calendar.current.component(.year, from: date) }
}

struct HistoryProvider: TimelineProvider {
  func placeholder(in context: Context) -> HistoryEntry {
    HistoryEntry(date: Date(), history: sampleHistory(), hasData: true)
  }

  func getSnapshot(in context: Context, completion: @escaping (HistoryEntry) -> Void) {
    completion(entry(at: Date(), preview: context.isPreview))
  }

  // Redraw at each midnight so the current-month ring moves on the 1st
  func getTimeline(in context: Context, completion: @escaping (Timeline<HistoryEntry>) -> Void) {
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

  private func entry(at date: Date, preview: Bool) -> HistoryEntry {
    let snap = loadSnapshot()
    let history = snap?.history
    // Widget gallery with nobody tracked yet: show an example
    if preview && (history?.people.isEmpty ?? true) {
      return HistoryEntry(date: date, history: sampleHistory(), hasData: true)
    }
    return HistoryEntry(date: date, history: history, hasData: snap != nil)
  }
}

struct PaymentHistoryWidget: Widget {
  let kind = "PaymentHistoryWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: HistoryProvider()) { entry in
      PaymentHistoryView(entry: entry)
        .containerBackground(for: .widget) { Palette.background }
        .widgetURL(URL(string: "renewa://payment-history"))
    }
    .configurationDisplayName("Payment history")
    .description("Who paid their Family Sharing share each month.")
    .supportedFamilies([.systemMedium])
  }
}

private let monthNames = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]
private let maxRows = 4
private let cellWidth: CGFloat = 17  // fits "Jan" above each dot
private let dotSize: CGFloat = 14
private let cellGap: CGFloat = 1.5

struct PaymentHistoryView: View {
  let entry: HistoryEntry

  var body: some View {
    let history = entry.history
    let all = history?.people ?? []
    // 4 rows fit; with more people, 3 rows + the "+N more" line
    let rows = (history?.count ?? 0) > maxRows ? maxRows - 1 : maxRows
    let people = Array(all.prefix(rows))
    // A snapshot from last year (app not opened since Jan 1): don't mark a month
    let current = history?.year == entry.currentYear ? entry.currentMonth : -1

    VStack(alignment: .leading, spacing: 6) {
      HistoryHeader(history: history)

      if people.isEmpty {
        Spacer(minLength: 0)
        HistoryEmpty(hasData: entry.hasData)
        Spacer(minLength: 0)
      } else {
        // Month names, aligned with the dots below
        HStack(spacing: 6) {
          Spacer(minLength: 0)
          HStack(spacing: cellGap) {
            ForEach(0..<12, id: \.self) { i in
              Text(monthNames[i])
                .font(.system(size: 8, weight: i == current ? .heavy : .semibold))
                .foregroundStyle(i == current ? Palette.accentText : Palette.secondary)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .frame(width: cellWidth)
            }
          }
        }
        VStack(spacing: 5) {
          ForEach(people, id: \.self) { person in
            PersonRow(person: person, current: current)
          }
        }
        Spacer(minLength: 0)
        if let history, history.count > people.count {
          Text("+\(history.count - people.count) more in Renewa")
            .font(.system(size: 9.5, weight: .medium))
            .foregroundStyle(Palette.secondary)
        }
      }
    }
  }
}

struct HistoryHeader: View {
  let history: History?

  var body: some View {
    HStack(spacing: 6) {
      Text("PAYMENT HISTORY")
        .font(.system(size: 10, weight: .bold))
        .kerning(0.6)
        .foregroundStyle(Palette.accentText)
        .lineLimit(1)
      if let year = history?.year {
        Text(String(year))
          .font(.system(size: 10, weight: .semibold))
          .foregroundStyle(Palette.secondary)
      }
      Spacer(minLength: 4)
      if let history, history.count > 0 {
        StatusPill(unpaid: history.unpaidNow)
      }
    }
  }
}

// "2 unpaid" (amber) or "All paid" (green) for the current cycle
struct StatusPill: View {
  let unpaid: Int

  var body: some View {
    let owes = unpaid > 0
    let fg = owes ? Palette.due : Palette.accentText
    HStack(spacing: 3) {
      Image(systemName: owes ? "clock" : "checkmark")
        .font(.system(size: 7.5, weight: .bold))
      Text(owes ? "\(unpaid) unpaid" : "All paid")
        .font(.system(size: 9, weight: .bold))
        .lineLimit(1)
    }
    .foregroundStyle(fg)
    .padding(.horizontal, 6)
    .padding(.vertical, 2.5)
    .background(Capsule().fill(owes ? HistoryColors.amberSoft : HistoryColors.greenSoft))
    .fixedSize()
    .layoutPriority(1)
  }
}

struct PersonRow: View {
  let person: HistoryPerson
  let current: Int

  var body: some View {
    HStack(spacing: 6) {
      // Names only: member photos live in the app's own folder, which the
      // widget can't read, so no avatar here
      Text(person.name)
        .font(.system(size: 12, weight: .semibold))
        .foregroundStyle(Palette.text)
        .lineLimit(1)
        .truncationMode(.tail)
        .privacySensitive()

      Spacer(minLength: 2)

      HStack(spacing: cellGap) {
        ForEach(0..<12, id: \.self) { i in
          MonthDot(status: i < person.months.count ? person.months[i] : "none")
            .frame(width: dotSize, height: dotSize)
            .frame(width: cellWidth)
        }
      }
    }
    .frame(height: 18)
  }
}

// Same statuses and icons as MonthCell in the app, so it reads without color
struct MonthDot: View {
  let status: String

  var body: some View {
    switch status {
    case "paid":
      ZStack {
        Circle().fill(Palette.accentText)
        Image(systemName: "checkmark")
          .font(.system(size: 7, weight: .heavy))
          .foregroundStyle(Palette.background)
      }
    case "unpaid":
      ZStack {
        Circle().fill(HistoryColors.redSoft)
        Circle().strokeBorder(HistoryColors.redBorder, lineWidth: 1)
        Image(systemName: "xmark")
          .font(.system(size: 6.5, weight: .heavy))
          .foregroundStyle(HistoryColors.redText)
      }
    case "partial":
      ZStack {
        Circle().fill(HistoryColors.amberSoft)
        Circle().strokeBorder(HistoryColors.amberBorder, lineWidth: 1)
        Image(systemName: "minus")
          .font(.system(size: 7, weight: .heavy))
          .foregroundStyle(Palette.due)
      }
    case "pending":
      Circle().strokeBorder(Palette.due, lineWidth: 1.5)
    default:
      Circle().fill(Palette.border).frame(width: 4, height: 4)
    }
  }
}

struct HistoryEmpty: View {
  let hasData: Bool

  var body: some View {
    HStack(spacing: 10) {
      ZStack {
        Circle().fill(HistoryColors.greenSoft)
        Image(systemName: "person.2")
          .font(.system(size: 15, weight: .semibold))
          .foregroundStyle(Palette.accentText)
      }
      .frame(width: 36, height: 36)
      VStack(alignment: .leading, spacing: 2) {
        Text(hasData ? "No one to track yet" : "Open Renewa")
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(Palette.text)
        Text(
          hasData
            ? "Add members in a subscription's Family Sharing to see who paid each month."
            : "Your Family Sharing payments will show here."
        )
        .font(.system(size: 11))
        .foregroundStyle(Palette.secondary)
        .lineLimit(2)
      }
    }
  }
}

// Status colors from constants/palette.ts (light / dark)
enum HistoryColors {
  static let redSoft = Color.dynamic(light: "#FEE2E2", dark: "#3F1A1A")
  static let redBorder = Color.dynamic(light: "#FECACA", dark: "#6B2626")
  static let redText = Color.dynamic(light: "#DC2626", dark: "#F87171")
  static let amberSoft = Color.dynamic(light: "#FEF3C7", dark: "#3A2C0E")
  static let amberBorder = Color.dynamic(light: "#FDE68A", dark: "#5C4513")
  static let greenSoft = Color.dynamic(light: "#ECFBE0", dark: "#22301A")
}

// Example data for the widget gallery only (generic names)
func sampleHistory() -> History {
  let month = Calendar.current.component(.month, from: Date()) - 1
  func row(_ missed: Set<Int>, partial: Set<Int> = [], pendingNow: Bool) -> [String] {
    (0..<12).map { i in
      if i > month { return "none" }
      if i == month { return pendingNow ? "pending" : "paid" }
      if missed.contains(i) { return "unpaid" }
      if partial.contains(i) { return "partial" }
      return "paid"
    }
  }
  let year = Calendar.current.component(.year, from: Date())
  return History(
    year: year, count: 4, unpaidNow: 1,
    people: [
      HistoryPerson(name: "Alex", initials: "A", color: "#3B82F6", months: row([2], pendingNow: true)),
      HistoryPerson(name: "Sam", initials: "S", color: "#EC4899", months: row([], partial: [4], pendingNow: false)),
      HistoryPerson(name: "Jordan", initials: "J", color: "#10B981", months: row([], pendingNow: false)),
      HistoryPerson(name: "Taylor", initials: "T", color: "#F97316", months: row([], pendingNow: false)),
    ])
}
