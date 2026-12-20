import SwiftUI
import WidgetKit

@main
struct RenewaWidgets: WidgetBundle {
  var body: some Widget {
    RenewaWidget()
    MonthlyTotalWidget()
    PaymentHistoryWidget()
  }
}
