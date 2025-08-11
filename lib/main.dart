import 'dart:math';
import 'dart:ui';

import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());
}

/// Hlavní aplikace
class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'UNILOVE',
      theme: ThemeData.dark(),
      debugShowCheckedModeBanner: false,
      home: const SplashScreen(),
    );
  }
}

/// Splash screen s plexus animací a textem UNILOVE
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late List<_Particle> _particles;
  final Random _rnd = Random();

  // nastavení
  static const int particleCount = 80;
  static const double maxSpeed = 0.6;
  static const double lineDistance = 120.0;
  static const Duration splashDuration = Duration(seconds: 4);

  Size _size = Size.zero;

  @override
  void initState() {
    super.initState();
    _particles = [];
    _controller = AnimationController.unbounded(vsync: this)
      ..addListener(_tick)
      ..repeat(min: 0, max: 1, period: const Duration(milliseconds: 16));
    // Časový plán ukončení splash
    Future.delayed(splashDuration, _finishSplash);
  }

  void _finishSplash() {
    // Fade out animace: zastavíme controller a přejdeme
    _controller.stop();
    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 700),
        pageBuilder: (_, __, ___) => const HomeScreen(),
        transitionsBuilder: (ctx, anim, sec, child) {
          return FadeTransition(opacity: anim, child: child);
        },
      ),
    );
  }

  void _tick() {
    if (_size == Size.zero) return;
    for (final p in _particles) {
      p.x += p.vx;
      p.y += p.vy;

      // odrážení od okrajů (mírné)
      if (p.x <= 0 && p.vx < 0) p.vx = -p.vx;
      if (p.x >= _size.width && p.vx > 0) p.vx = -p.vx;
      if (p.y <= 0 && p.vy < 0) p.vy = -p.vy;
      if (p.y >= _size.height && p.vy > 0) p.vy = -p.vy;
    }
    setState(() {}); // překreslení
  }

  void _initParticlesIfNeeded() {
    if (_size == Size.zero) return;
    if (_particles.isNotEmpty) return;
    for (int i = 0; i < particleCount; i++) {
      final x = _rnd.nextDouble() * _size.width;
      final y = _rnd.nextDouble() * _size.height;
      final angle = _rnd.nextDouble() * 2 * pi;
      final speed = _rnd.nextDouble() * maxSpeed;
      _particles.add(_Particle(
        x: x,
        y: y,
        vx: cos(angle) * speed,
        vy: sin(angle) * speed,
        radius: 1.6 + _rnd.nextDouble() * 2.4,
        hue: 280 + _rnd.nextDouble() * 80, // fialovo-ružová variace
      ));
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // získat velikost obrazovky po vykreslení
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final s = MediaQuery.of(context).size;
      if (mounted) {
        setState(() {
          _size = s;
          _initParticlesIfNeeded();
        });
      }
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Color _bgColor() => const Color(0xFF0B0F1A);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bgColor(),
      body: Stack(
        children: [
          // Plexus kresba
          Positioned.fill(
            child: CustomPaint(
              painter: _PlexusPainter(
                particles: _particles,
                lineDistance: lineDistance,
                colorBase: const Color(0xFFFF6B9C),
              ),
            ),
          ),

          // Centered UNILOVE text
          Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Flutter text (menší) nad logem
                const Text(
                  'Flutter',
                  style: TextStyle(
                    fontSize: 18,
                    letterSpacing: 2,
                    color: Colors.white70,
                    fontWeight: FontWeight.w400,
                  ),
                ),
                const SizedBox(height: 8),
                // UNILOVE velké
                Text(
                  'UNILOVE',
                  style: TextStyle(
                    fontSize: 56,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 6,
                    foreground: Paint()
                      ..shader = LinearGradient(
                        colors: [
                          const Color(0xFFff8ab8),
                          const Color(0xFFff5f8d),
                          const Color(0xFFb84dff),
                        ],
                      ).createShader(const Rect.fromLTWH(0, 0, 300, 100)),
                    shadows: [
                      Shadow(
                        blurRadius: 30,
                        color: const Color(0xFFff5f8d).withOpacity(0.35),
                        offset: const Offset(0, 12),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // volitelný copyright dole
          Positioned(
            bottom: 18,
            left: 0,
            right: 0,
            child: Center(
              child: Text(
                '© UNILOVE',
                style: TextStyle(color: Colors.white12, fontSize: 12),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Painter, který kreslí body a linky mezi nimi
class _PlexusPainter extends CustomPainter {
  final List<_Particle> particles;
  final double lineDistance;
  final Color colorBase;

  _PlexusPainter({
    required this.particles,
    required this.lineDistance,
    required this.colorBase,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();
    // pozadí - lehký gradient overlay pro hloubku
    final rect = Offset.zero & size;
    final bg = Paint()
      ..shader = RadialGradient(
        center: const Alignment(-0.5, -0.3),
        radius: 1.0,
        colors: [
          colorBase.withOpacity(0.06),
          Colors.transparent,
        ],
      ).createShader(rect);
    canvas.drawRect(rect, bg);

    // draw lines
    final linePaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.9
      ..strokeCap = StrokeCap.round;

    for (int i = 0; i < particles.length; i++) {
      final a = particles[i];
      for (int j = i + 1; j < particles.length; j++) {
        final b = particles[j];
        final dx = a.x - b.x;
        final dy = a.y - b.y;
        final dist2 = dx * dx + dy * dy;
        if (dist2 <= lineDistance * lineDistance) {
          final dist = sqrt(dist2);
          final t = 1.0 - (dist / lineDistance);
          final alpha = (t * 0.6).clamp(0.0, 0.6);
          linePaint.color = colorBase.withOpacity(alpha);
          canvas.drawLine(Offset(a.x, a.y), Offset(b.x, b.y), linePaint);
        }
      }
    }

    // draw particles with glow
    for (final p in particles) {
      final col = HSVColor.fromAHSV(1, p.hue % 360, 0.9, 0.95).toColor();
      final blurPaint = Paint()
        ..color = col.withOpacity(0.12)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 12);
      canvas.drawCircle(Offset(p.x, p.y), p.radius * 2.2, blurPaint);

      final centerPaint = Paint()..color = col;
      canvas.drawCircle(Offset(p.x, p.y), p.radius, centerPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _PlexusPainter oldDelegate) => true;
}

/// Jednoduchý model částice
class _Particle {
  double x;
  double y;
  double vx;
  double vy;
  double radius;
  double hue;

  _Particle({
    required this.x,
    required this.y,
    required this.vx,
    required this.vy,
    required this.radius,
    required this.hue,
  });
}

/// Jednoduchá hlavní obrazovka po splash
class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('UNILOVE Home'),
      ),
      body: const Center(
        child: Text('Welcome to UNILOVE!', style: TextStyle(fontSize: 20)),
      ),
    );
  }
}
