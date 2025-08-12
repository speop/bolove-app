import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool isRegister = false;
  final emailController = TextEditingController();
  final passwordController = TextEditingController();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Center(
            child: SingleChildScrollView(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  // Hravá hláška
                  Text(
                    isRegister
                        ? "🎉 Vítej mezi nás! Stačí se zaregistrovat."
                        : "🔑 Přihlášení – dobrodružství začíná!",
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: Theme.of(context).colorScheme.primary,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 32),

                  // Email input
                  TextField(
                    controller: emailController,
                    decoration: const InputDecoration(
                      labelText: 'Email',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Password input
                  TextField(
                    controller: passwordController,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'Heslo',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 24),

                  // Přihlásit/Registrovat button
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () {
                        // TODO: implementace login/register
                      },
                      child: Text(isRegister ? 'Registrovat se' : 'Přihlásit se'),
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Toggle režim
                  GestureDetector(
                    onTap: () {
                      setState(() {
                        isRegister = !isRegister;
                      });
                    },
                    child: Text(
                      isRegister
                          ? "Už máš účet? Přihlas se!"
                          : "Nemáš účet? Registruj se!",
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.secondary,
                        decoration: TextDecoration.underline,
                      ),
                    ),
                  ),

                  const SizedBox(height: 32),

                  // Horizontální čára s "nebo"
                  Row(
                    children: [
                      Expanded(child: Divider(thickness: 1, color: Colors.grey[400])),
                      const Padding(
                        padding: EdgeInsets.symmetric(horizontal: 8.0),
                        child: Text("nebo"),
                      ),
                      Expanded(child: Divider(thickness: 1, color: Colors.grey[400])),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // Sociální tlačítka
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    children: [
                      _socialButton(FontAwesomeIcons.apple, Colors.black, onTap: () {}),
                      _socialButton(FontAwesomeIcons.facebook, Colors.blue[800]!, onTap: () {}),
                      _socialButton(FontAwesomeIcons.google, Colors.red[600]!, onTap: () {}),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _socialButton(IconData icon, Color color, {required VoidCallback onTap}) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          border: Border.all(color: Colors.grey[400]!),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Icon(icon, size: 28, color: color),
      ),
    );
  }
}
