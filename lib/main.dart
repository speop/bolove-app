import 'package:bolove/generated/theme_provider.g.dart';
import 'package:bolove/splash_screen.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'UI/screens/homeScreen.dart';

void main() {
  runApp(
    ChangeNotifierProvider(
      create: (_) => ThemeProvider(),
      child: const BoLove(),
    ),
  );
}

class BoLove extends StatelessWidget {
  const BoLove({super.key});

  @override
  Widget build(BuildContext context) {
    final themeProvider = Provider.of<ThemeProvider>(context);

    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData.light(),
      darkTheme: ThemeData.dark(),
      themeMode: themeProvider.flutterThemeMode, // reaguje na systém
      home: SplashScreen(
        onReady: () async {
          await Future.delayed(const Duration(seconds: 3));
        },
        nextScreen: const HomeScreen(),
      ),
    );
  }
}
