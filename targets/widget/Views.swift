import SwiftUI
import WidgetKit

// Same colors as constants/palette.ts (light / dark)
extension Color {
  init(hex: String) {
    var s = hex.trimmingCharacters(in: .whitespaces)
    if s.hasPrefix("#") { s.removeFirst() }
    let v = UInt64(s, radix: 16) ?? 0x9EE770
    self.init(
      .sRGB,
      red: Double((v >> 16) & 0xFF) / 255,
      green: Double((v >> 8) & 0xFF) / 255,
      blue: Double(v & 0xFF) / 255)
  }

  static func dynamic(light: String, dark: String) -> Color {
    Color(
      UIColor { traits in
        UIColor(Color(hex: traits.userInterfaceStyle == .dark ? dark : light))
      })
  }
}

enum Palette {
  static let background = Color.dynamic(light: "#FFFFFF", dark: "#1C1C1E")
  static let text = Color.dynamic(light: "#111827", dark: "#F4F4F5")
  static let secondary = Color.dynamic(light: "#6B7280", dark: "#A1A1AA")
  static let past = Color.dynamic(light: "#6B7280", dark: "#8E8E93")
  static let border = Color.dynamic(light: "#E5E7EB", dark: "#2C2C2E")
  static let accentText = Color.dynamic(light: "#3F7D1C", dark: "#9EE770")
  static let due = Color.dynamic(light: "#B45309", dark: "#FBBF24")
  static let lime = Color(hex: "#9EE770")
  static let onLime = Color(hex: "#163300")
  // BRAND_GRADIENT in constants/palette.ts (same in light and dark)
  static let brandGradient = LinearGradient(
    colors: [Color(hex: "#C5F59E"), Color(hex: "#9EE770"), Color(hex: "#7ACC4A")],
    startPoint: .topLeading,
    endPoint: .bottomTrailing)
}

// MARK: - Widget

struct RenewaWidget: Widget {
  let kind = "RenewaWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: RenewaProvider()) { entry in
      RenewaWidgetView(entry: entry)
    }
    .configurationDisplayName("Renewing soon")
    .description("What renews next, and this month at a glance.")
    .supportedFamilies([.systemMedium, .systemLarge, .accessoryRectangular])
  }
}

struct RenewaWidgetView: View {
  @Environment(\.widgetFamily) var family
  let entry: RenewaEntry

  var body: some View {
    switch family {
    case .accessoryRectangular:
      LockScreenView(entry: entry)
        .containerBackground(for: .widget) { Color.clear }
    case .systemLarge:
      LargeView(entry: entry)
        .containerBackground(for: .widget) { Palette.background }
    default:
      MediumView(entry: entry)
        .containerBackground(for: .widget) { Palette.background }
    }
  }
}

// MARK: - Medium: next renewals (left) + this month (right)

struct MediumView: View {
  let entry: RenewaEntry

  var body: some View {
    HStack(alignment: .top, spacing: 12) {
      UpcomingList(entry: entry)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      Rectangle()
        .fill(Palette.border)
        .frame(width: 1)
      MonthGrid(entry: entry)
        .frame(width: 136)
    }
    // Tapping outside a row opens the Timeline
    .widgetURL(URL(string: "renewa://timeline"))
  }
}

struct UpcomingList: View {
  let entry: RenewaEntry

  var body: some View {
    let items = entry.upcomingThisMonth(3)
    VStack(alignment: .leading, spacing: 6) {
      Text("RENEWS SOON")
        .font(.system(size: 11, weight: .bold))
        .kerning(0.6)
        .foregroundStyle(Palette.accentText)

      if !entry.hasData {
        EmptyMessage(title: "Open Renewa", subtitle: "Your renewals will show here.")
      } else if items.isEmpty {
        if let next = entry.upcoming(1).first {
          EmptyMessage(
            title: "All done for \(entry.monthName)",
            subtitle: "Next: \(next.name), \(entry.whenText(next))")
        } else {
          EmptyMessage(title: "Nothing due soon", subtitle: "Enjoy the quiet.")
        }
      } else {
        ForEach(items, id: \.uid) { r in
          Link(destination: r.detailsURL) {
            RenewalRow(entry: entry, renewal: r)
          }
        }
      }
      Spacer(minLength: 0)
    }
  }
}

struct EmptyMessage: View {
  let title: String
  let subtitle: String

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(title)
        .font(.system(size: 14, weight: .semibold))
        .foregroundStyle(Palette.text)
      Text(subtitle)
        .font(.system(size: 12))
        .foregroundStyle(Palette.secondary)
    }
    .padding(.top, 6)
  }
}

// Same as ServiceLogo / InitialsAvatar in the app: a round tile with the
// brand logo, a color logo on white, letters, or initials.
struct ServiceTile: View {
  let renewal: Renewal
  let size: CGFloat

  var body: some View {
    let kind = renewal.logoKind ?? "initials"
    let image = renewal.logoId.flatMap { UIImage(named: "logo_\($0)") }
    let whiteTile = kind == "svg" && image != nil

    ZStack {
      Circle().fill(whiteTile ? Color.white : Color(hex: renewal.color))
      if let image, kind == "glyph" || kind == "svg" {
        Image(uiImage: image)
          .resizable()
          .scaledToFit()
          .frame(
            width: size * (whiteTile ? 0.56 : 0.52),
            height: size * (whiteTile ? 0.56 : 0.52))
      } else {
        let text = kind == "text" ? (renewal.logoText ?? renewal.initials) : renewal.initials
        Text(text)
          .font(.system(size: size * (text.count <= 2 ? 0.4 : text.count <= 3 ? 0.32 : 0.25), weight: .heavy))
          .foregroundStyle(renewal.logoFg.map { Color(hex: $0) } ?? .white)
          .lineLimit(1)
          .minimumScaleFactor(0.6)
          .padding(.horizontal, 2)
      }
    }
    .frame(width: size, height: size)
    // Hairline so white and black tiles still show on the widget background
    .overlay(Circle().stroke(Palette.border, lineWidth: 0.5))
  }
}

struct RenewalRow: View {
  let entry: RenewaEntry
  let renewal: Renewal

  var body: some View {
    let soon = entry.daysUntil(renewal) <= 1
    HStack(spacing: 8) {
      ServiceTile(renewal: renewal, size: 26)
      VStack(alignment: .leading, spacing: 1) {
        Text(renewal.name)
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(Palette.text)
          .lineLimit(1)
        HStack(spacing: 0) {
          Text(entry.whenText(renewal))
            .fontWeight(.semibold)
            .foregroundStyle(soon ? Palette.due : Palette.secondary)
          Text(" · ")
            .foregroundStyle(Palette.secondary)
          Text(renewal.amount)
            .foregroundStyle(Palette.secondary)
            .privacySensitive()
        }
        .font(.system(size: 11))
        .lineLimit(1)
      }
    }
  }
}

struct MonthModel {
  let monthName: String
  let weekdays: [String]
  let cells: [Int?]
  let rows: Int
  let todayNumber: Int
  let dots: [Int: [String]]

  init(entry: RenewaEntry) {
    let cal = Calendar.current
    let today = entry.today
    let monthStart =
      cal.date(from: cal.dateComponents([.year, .month], from: today)) ?? today
    let dayCount = cal.range(of: .day, in: .month, for: monthStart)?.count ?? 30
    let lead = (cal.component(.weekday, from: monthStart) - cal.firstWeekday + 7) % 7
    cells = Array(repeating: nil, count: lead) + (1...dayCount).map { Optional($0) }
    rows = (cells.count + 6) / 7
    todayNumber = cal.component(.day, from: today)

    // Service colors per day of this month (up to 3 dots)
    var byDay: [Int: [String]] = [:]
    for r in entry.renewals
    where cal.isDate(r.day, equalTo: monthStart, toGranularity: .month) {
      let d = cal.component(.day, from: r.day)
      if (byDay[d]?.count ?? 0) < 3 { byDay[d, default: []].append(r.color) }
    }
    dots = byDay

    let symbols = cal.veryShortWeekdaySymbols
    weekdays = (0..<7).map { symbols[(cal.firstWeekday - 1 + $0) % 7] }
    let f = DateFormatter()
    f.locale = Locale(identifier: "en_US")
    f.dateFormat = "MMMM"
    monthName = f.string(from: monthStart).uppercased()
  }

  func day(at index: Int) -> Int? {
    index < cells.count ? cells[index] : nil
  }
}

struct MonthGrid: View {
  let entry: RenewaEntry
  // Large widget: bigger days, no month title (the total strip shows it)
  var large = false

  var body: some View {
    let m = MonthModel(entry: entry)
    let rowHeight: CGFloat = large ? (m.rows > 5 ? 20 : 24) : (m.rows > 5 ? 17 : 20)
    VStack(alignment: .leading, spacing: large ? 4 : 3) {
      if !large {
        Text(m.monthName)
          .font(.system(size: 11, weight: .bold))
          .kerning(0.6)
          .foregroundStyle(Palette.text)
      }
      HStack(spacing: 0) {
        ForEach(0..<7, id: \.self) { i in
          Text(m.weekdays[i])
            .font(.system(size: large ? 9 : 8, weight: .semibold))
            .foregroundStyle(Palette.secondary)
            .frame(maxWidth: .infinity)
        }
      }
      VStack(spacing: 0) {
        ForEach(0..<m.rows, id: \.self) { row in
          HStack(spacing: 0) {
            ForEach(0..<7, id: \.self) { col in
              DayCell(model: m, day: m.day(at: row * 7 + col), large: large)
                .frame(maxWidth: .infinity)
                .frame(height: rowHeight)
            }
          }
        }
      }
    }
  }
}

struct DayCell: View {
  let model: MonthModel
  let day: Int?
  var large = false

  var body: some View {
    if let day {
      let isToday = day == model.todayNumber
      let isPast = day < model.todayNumber
      let colors = model.dots[day] ?? []
      VStack(spacing: 1) {
        ZStack {
          if isToday {
            Circle().fill(Palette.lime)
          }
          Text("\(day)")
            .font(.system(size: large ? 11 : 9.5, weight: isToday ? .heavy : .medium))
            .foregroundStyle(isToday ? Palette.onLime : (isPast ? Palette.past : Palette.text))
            .minimumScaleFactor(0.8)
        }
        .frame(width: large ? 18 : 15, height: large ? 18 : 15)
        HStack(spacing: large ? 2 : 1.5) {
          ForEach(Array(colors.enumerated()), id: \.offset) { _, hex in
            Circle()
              .fill(Color(hex: hex))
              .frame(width: 4, height: 4)
              .opacity(isPast ? 0.35 : 1)
          }
        }
        .frame(height: 4)
      }
    } else {
      Color.clear
    }
  }
}

// MARK: - Lock Screen (one color; iOS tints it)

struct LockScreenView: View {
  let entry: RenewaEntry

  var body: some View {
    let next = entry.upcoming(1).first
    VStack(alignment: .leading, spacing: 0) {
      if let next {
        Text(next.name)
          .font(.headline)
          .widgetAccentable()
          .lineLimit(1)
        HStack(spacing: 0) {
          Text(entry.whenText(next))
          Text(" · ")
          // Hidden while the iPhone is locked
          Text(next.amount).privacySensitive()
        }
        .font(.subheadline)
        .lineLimit(1)
        if let more = moreText(after: next) {
          Text(more)
            .font(.subheadline)
            .foregroundStyle(.secondary)
            .lineLimit(1)
        }
      } else {
        Text("Renewa")
          .font(.headline)
          .widgetAccentable()
        Text(entry.hasData ? "Nothing due soon" : "Open the app to start")
          .font(.subheadline)
          .lineLimit(2)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .widgetURL(next?.detailsURL ?? URL(string: "renewa://"))
  }

  private func moreText(after next: Renewal) -> String? {
    let sameDay = entry.renewals.filter { $0.date == next.date }.count - 1
    if sameDay > 0 {
      let when = entry.daysUntil(next) <= 1 ? entry.whenText(next).lowercased() : "that day"
      return "+\(sameDay) more \(when)"
    }
    let week = entry.upcoming(50).filter { entry.daysUntil($0) < 7 }.count - 1
    return week > 0 ? "+\(week) more this week" : nil
  }
}

// MARK: - Small: monthly total (mini Vault card)

struct MonthlyTotalWidget: Widget {
  let kind = "MonthlyTotalWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: RenewaProvider()) { entry in
      MonthlyTotalView(entry: entry)
        .containerBackground(for: .widget) { Palette.brandGradient }
    }
    .configurationDisplayName("Monthly total")
    .description("What your subscriptions cost each month.")
    .supportedFamilies([.systemSmall])
  }
}

struct MonthlyTotalView: View {
  let entry: RenewaEntry

  var body: some View {
    let totals = entry.totals
    let active = totals?.active ?? 0
    VStack(alignment: .leading, spacing: 0) {
      HStack(spacing: 4) {
        Text("MONTHLY")
          .font(.system(size: 10, weight: .bold))
          .kerning(0.6)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
        Spacer(minLength: 4)
        if active > 0 {
          ActivePill(active: active)
        }
      }

      Spacer(minLength: 0)

      Text(totals?.monthly ?? "₱0")
        .font(.system(size: 30, weight: .heavy))
        .lineLimit(1)
        .minimumScaleFactor(0.5)
        .privacySensitive()
      Text(
        active > 0
          ? "per month"
          : (entry.hasData ? "Add your first subscription" : "Open Renewa to start")
      )
      .font(.system(size: 12, weight: .semibold))
      .opacity(0.75)
      .lineLimit(2)

      if let totals, active > 0 {
        Rectangle()
          .fill(Palette.onLime.opacity(0.18))
          .frame(height: 1)
          .padding(.top, 10)
          .padding(.bottom, 8)
        HStack {
          Text("Yearly").opacity(0.8)
          Spacer(minLength: 4)
          Text(totals.yearly)
            .fontWeight(.bold)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .privacySensitive()
        }
        .font(.system(size: 11))
      }
    }
    .foregroundStyle(Palette.onLime)
    // Opens the Vault
    .widgetURL(URL(string: "renewa://"))
  }
}

// "8 active" on the gradient. One line, never wraps: the label next to it
// shrinks first.
struct ActivePill: View {
  let active: Int

  var body: some View {
    HStack(spacing: 3) {
      Circle()
        .fill(Palette.onLime)
        .frame(width: 4, height: 4)
      Text("\(active) active")
        .font(.system(size: 9, weight: .bold))
        .lineLimit(1)
    }
    .fixedSize()
    .padding(.horizontal, 6)
    .padding(.vertical, 2)
    .background(Capsule().fill(Color.white.opacity(0.45)))
    .layoutPriority(1)
  }
}

// MARK: - Large: total strip + month + renews soon

struct LargeView: View {
  let entry: RenewaEntry

  var body: some View {
    let items = entry.upcomingThisMonth(3)
    let left = entry.upcomingThisMonth(1000).count
    VStack(alignment: .leading, spacing: 0) {
      Link(destination: URL(string: "renewa://")!) {
        TotalStrip(entry: entry)
      }
      Link(destination: URL(string: "renewa://timeline")!) {
        MonthGrid(entry: entry, large: true)
      }
      .padding(.top, 10)
      Rectangle()
        .fill(Palette.border)
        .frame(height: 1)
        .padding(.vertical, 8)
      HStack {
        Text("RENEWS SOON")
          .font(.system(size: 10, weight: .bold))
          .kerning(0.6)
          .foregroundStyle(Palette.accentText)
        Spacer(minLength: 4)
        if left > 0 {
          Text("\(left) left in \(entry.monthName)")
            .font(.system(size: 10, weight: .semibold))
            .foregroundStyle(Palette.secondary)
            .lineLimit(1)
        }
      }
      VStack(alignment: .leading, spacing: 4) {
        if !entry.hasData {
          EmptyMessage(title: "Open Renewa", subtitle: "Your renewals will show here.")
        } else if items.isEmpty {
          if let next = entry.upcoming(1).first {
            EmptyMessage(
              title: "All done for \(entry.monthName)",
              subtitle: "Next: \(next.name), \(entry.whenText(next))")
          } else {
            EmptyMessage(title: "Nothing due soon", subtitle: "Enjoy the quiet.")
          }
        } else {
          ForEach(items, id: \.uid) { r in
            Link(destination: r.detailsURL) {
              LargeRow(entry: entry, renewal: r)
            }
          }
        }
      }
      .padding(.top, 6)
      Spacer(minLength: 0)
    }
  }
}

// Mini Vault card at the top of the large widget
struct TotalStrip: View {
  let entry: RenewaEntry

  var body: some View {
    let totals = entry.totals
    let active = totals?.active ?? 0
    VStack(alignment: .leading, spacing: 0) {
      HStack(spacing: 4) {
        Text("MONTHLY · \(entry.monthName.uppercased())")
          .font(.system(size: 10, weight: .bold))
          .kerning(0.6)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
        Spacer(minLength: 4)
        if active > 0 {
          ActivePill(active: active)
        }
      }
      Spacer(minLength: 0)
      HStack(alignment: .firstTextBaseline, spacing: 4) {
        Text(totals?.monthly ?? "₱0")
          .font(.system(size: 26, weight: .heavy))
          .lineLimit(1)
          .minimumScaleFactor(0.6)
          .privacySensitive()
        Text("/ month")
          .font(.system(size: 12, weight: .semibold))
          .opacity(0.75)
          .fixedSize()
        Spacer(minLength: 6)
        if let totals, active > 0 {
          HStack(spacing: 0) {
            Text(totals.yearly)
              .fontWeight(.bold)
              .privacySensitive()
            Text(" / year").opacity(0.8)
          }
          .font(.system(size: 11))
          .lineLimit(1)
          .fixedSize()
        }
      }
    }
    .padding(.horizontal, 12)
    .padding(.vertical, 10)
    .frame(height: 74)
    .frame(maxWidth: .infinity)
    .background(
      RoundedRectangle(cornerRadius: 16, style: .continuous)
        .fill(Palette.brandGradient)
    )
    .foregroundStyle(Palette.onLime)
  }
}

struct LargeRow: View {
  let entry: RenewaEntry
  let renewal: Renewal

  var body: some View {
    let soon = entry.daysUntil(renewal) <= 1
    HStack(spacing: 10) {
      ServiceTile(renewal: renewal, size: 26)
      VStack(alignment: .leading, spacing: 1) {
        Text(renewal.name)
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(Palette.text)
          .lineLimit(1)
        Text(entry.whenText(renewal))
          .font(.system(size: 11, weight: .semibold))
          .foregroundStyle(soon ? Palette.due : Palette.secondary)
          .lineLimit(1)
      }
      Spacer(minLength: 6)
      Text(renewal.amount)
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(Palette.text)
        .lineLimit(1)
        .privacySensitive()
    }
    .frame(height: 30)
  }
}
