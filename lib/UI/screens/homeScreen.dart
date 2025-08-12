import 'package:bolove/generated/theme_provider.g.dart';
import 'package:flutter/material.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.generic.background,
      appBar: AppBar(title: const Text('BoLOVE Home')),
      body: const Center(child: Text('Welcome to BoLOVE codename Bergen!')),
    );
  }
}
