import 'package:bolove/generated/theme_provider.g.dart';
import 'package:bolove/services/auth_service.dart';
import 'package:bolove/splash_screen.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'UI/screens/login_screen.dart';
import 'UI/screens/homeScreen.dart';

void main() {
  runApp(
    ChangeNotifierProvider(
      create: (_) => ThemeProvider(),
      child: const BoLove(),
    ),
  );
}

class BoLove extends StatefulWidget {
  const BoLove({super.key});

  @override
  State<BoLove> createState() => _BoLoveState();
}

class _BoLoveState extends State<BoLove> {
  Widget? nextScreen;

  @override
  Widget build(BuildContext context) {
    final themeProvider = Provider.of<ThemeProvider>(context);

    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData.light(),
      darkTheme: ThemeData.dark(),
      themeMode: themeProvider.flutterThemeMode,
      home: SplashScreen(
        onReady: () async {
          await Future.delayed(const Duration(seconds: 3));
          final screen = await initApp();
          setState(() {
            nextScreen = screen;
          });
        },
        nextScreen: nextScreen,
      ),
    );
  }
}

Future<Widget?> initApp() async {
  final token = await AuthService().getToken();
  if (token != null && token.isNotEmpty) {
    return const HomeScreen();
  } else {
    return const LoginScreen();
  }
}
