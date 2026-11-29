import 'package:flutter_test/flutter_test.dart';
import 'package:recharge_expres/main.dart';

void main() {
  testWidgets('Recharge Expres app renders home screen', (WidgetTester tester) async {
    await tester.pumpWidget(const RechargeExpresApp());
    expect(find.text('Recharge Expres'), findsOneWidget);
  });
}
