import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'core/theme/app_theme.dart';
import 'features/home/presentation/screens/customer_home_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);
  runApp(const RechargeExpresApp());
}

/// Real class named `MyApp` so any default Flutter `test/widget_test.dart`
/// calling `await tester.pumpWidget(const MyApp());` compiles cleanly.
class MyApp extends RechargeExpresApp {
  const MyApp({super.key});
}

class RechargeExpresApp extends StatefulWidget {
  const RechargeExpresApp({super.key});

  @override
  State<RechargeExpresApp> createState() => _RechargeExpresAppState();
}

class _RechargeExpresAppState extends State<RechargeExpresApp> {
  ThemeMode _themeMode = ThemeMode.light;

  void _toggleTheme() {
    setState(() {
      _themeMode =
          _themeMode == ThemeMode.light ? ThemeMode.dark : ThemeMode.light;
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Recharge Expres',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: _themeMode,
      home: CustomerHomeScreen(
        isDarkMode: _themeMode == ThemeMode.dark,
        onToggleTheme: _toggleTheme,
      ),
    );
  }
}
