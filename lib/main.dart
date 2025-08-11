import 'package:flutter/material.dart';
import 'splash_screen.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});
  @override
  Widget build(BuildContext context) {
    final readyNotifier = ValueNotifier<bool>(false);

    // Simulace: nastavíme signál na true po 3 sekundách (nahraď tvým loadem)
    Future.delayed(const Duration(seconds: 3), () {
      readyNotifier.value = true;
    });

    return MaterialApp(
      debugShowCheckedModeBanner: false,
      home: SplashScreen(
        readyNotifier: readyNotifier,
        nextScreen: const HomeScreen(),
      ),
    );
  }
}

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('UNILOVE Home')),
      body: const Center(child: Text('Welcome to UNILOVE!')),
    );
  }
}
