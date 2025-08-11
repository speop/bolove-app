import 'dart:math';
import 'dart:ui';
import 'package:flutter/material.dart';

class SplashScreen extends StatefulWidget {
  final ValueNotifier<bool> readyNotifier;
  final Widget nextScreen;
  const SplashScreen({super.key, required this.readyNotifier, required this.nextScreen});
  @override State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with TickerProviderStateMixin {
  late final AnimationController _enterController, _exitController, _particleController;
  late List<_Particle> _particles;
  final Random _rnd = Random();
  Size _size = Size.zero;
  static const int particleCount = 80;
  static const double maxSpeed = 0.6, lineDistance = 120.0;
  bool _showText = true;

  @override
  void initState() {
    super.initState();
    _particles = [];
    _enterController = AnimationController(vsync: this, duration: const Duration(milliseconds: 900))..forward();
    _exitController = AnimationController(vsync: this, duration: const Duration(milliseconds: 700))
      ..addStatusListener((status) {
        if (status == AnimationStatus.completed) {
          setState(() => _showText = false);
        }
      });
    _particleController = AnimationController(vsync: this, duration: const Duration(days: 1))
      ..addListener(_tickParticles)..repeat();
    widget.readyNotifier.addListener(() { if (widget.readyNotifier.value) _startExitAnimation(); });
  }

  void _startExitAnimation() {
    if (!_exitController.isAnimating && _showText) {
      // místo nových částic jen zrychlíme ty stávající
      for (final p in _particles) {
        final angle = _rnd.nextDouble() * 2 * pi, speed = 1 + _rnd.nextDouble() * 2;
        p.vx = cos(angle) * speed; p.vy = sin(angle) * speed;
      }
      _exitController.forward();
    }
  }

  void _tickParticles() {
    if (_size == Size.zero) return;
    for (final p in _particles) {
      p.x += p.vx; p.y += p.vy;
      p.opacity -= 0.003; // pomalé mizení
    }
    _particles.removeWhere((p) => p.opacity <= 0);
    if (!_showText && _particles.isEmpty) _finishSplash();
    setState(() {});
  }

  void _finishSplash() {
    Navigator.of(context).pushReplacement(PageRouteBuilder(
      transitionDuration: const Duration(milliseconds: 500),
      pageBuilder: (_, __, ___) => widget.nextScreen,
      transitionsBuilder: (_, anim, __, child) => FadeTransition(opacity: anim, child: child),
    ));
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _size = MediaQuery.of(context).size;
      _initBackgroundParticles();
    });
  }

  void _initBackgroundParticles() {
    for (int i = 0; i < particleCount; i++) {
      final x = _rnd.nextDouble() * _size.width, y = _rnd.nextDouble() * _size.height;
      final angle = _rnd.nextDouble() * 2 * pi, speed = _rnd.nextDouble() * maxSpeed;
      _particles.add(_Particle(
          x: x, y: y, vx: cos(angle) * speed, vy: sin(angle) * speed,
          radius: 1.6 + _rnd.nextDouble() * 2.4, hue: 280 + _rnd.nextDouble() * 80, opacity: 1.0
      ));
    }
  }

  @override
  void dispose() {
    _enterController.dispose();
    _exitController.dispose();
    _particleController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final goldenWidth = MediaQuery.of(context).size.width / 1.618;
    return Scaffold(
      backgroundColor: const Color(0xFF0B0F1A),
      body: Stack(
        children: [
          Positioned.fill(child: CustomPaint(painter: _PlexusPainter(particles: _particles, lineDistance: lineDistance, colorBase: const Color(0xFFFF6B9C)))),
          if (_showText)
            AnimatedBuilder(
              animation: Listenable.merge([_enterController, _exitController]),
              builder: (context, child) {
                final enterValue = Curves.easeOutBack.transform(_enterController.value.clamp(0.0, 1.0));
                final exitValue = Curves.easeIn.transform(_exitController.value.clamp(0.0, 1.0));
                final scale = (1.5 - enterValue) * (1 - exitValue) + (1.0 - exitValue);
                final blur = (10.0 * (1 - enterValue)) + (10.0 * exitValue);
                final opacity = (enterValue * (1 - exitValue)).clamp(0.0, 1.0);
                return Center(
                  child: SizedBox(
                    width: goldenWidth,
                    child: Opacity(
                      opacity: opacity,
                      child: Transform.scale(
                        scale: scale,
                        child: ImageFiltered(
                          imageFilter: ImageFilter.blur(sigmaX: blur, sigmaY: blur),
                          child: Text(
                            'BoLOVE',
                            maxLines: 1,
                            softWrap: false,
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 56,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 6,
                              foreground: Paint()..shader = LinearGradient(
                                colors: [Color(0xFFFF6B9C), Color(0xFF9C6BFF)],
                              ).createShader(Rect.fromLTWH(0, 0, 300, 0)),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          Positioned(bottom: 18, left: 0, right: 0, child: Center(child: Text('© BoLOVE', style: TextStyle(color: Colors.white12, fontSize: 12)))),
        ],
      ),
    );
  }
}

class _PlexusPainter extends CustomPainter {
  final List<_Particle> particles;
  final double lineDistance;
  final Color colorBase;
  _PlexusPainter({required this.particles, required this.lineDistance, required this.colorBase});
  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    canvas.drawRect(rect, Paint()..shader = RadialGradient(
      center: const Alignment(-0.5, -0.3),
      radius: 1,
      colors: [colorBase.withOpacity(0.06), Colors.transparent],
    ).createShader(rect));
    final linePaint = Paint()..style = PaintingStyle.stroke..strokeWidth = 0.9;
    for (int i = 0; i < particles.length; i++) {
      for (int j = i + 1; j < particles.length; j++) {
        final a = particles[i], b = particles[j];
        final dx = a.x - b.x, dy = a.y - b.y, distSq = dx * dx + dy * dy;
        if (distSq <= lineDistance * lineDistance) {
          final t = 1 - (sqrt(distSq) / lineDistance);
          linePaint.color = colorBase.withOpacity((t * 0.6).clamp(0.0, 0.6));
          canvas.drawLine(Offset(a.x, a.y), Offset(b.x, b.y), linePaint);
        }
      }
    }
    for (final p in particles) {
      final col = HSVColor.fromAHSV(1, p.hue % 360, 0.9, 0.95).toColor();
      canvas.drawCircle(Offset(p.x, p.y), p.radius * 2.2, Paint()..color = col.withOpacity(0.12)..maskFilter = const MaskFilter.blur(BlurStyle.normal, 12));
      canvas.drawCircle(Offset(p.x, p.y), p.radius, Paint()..color = col);
    }
  }
  @override bool shouldRepaint(covariant _PlexusPainter oldDelegate) => true;
}

class _Particle {
  double x, y, vx, vy, radius, hue, opacity;
  _Particle({required this.x, required this.y, required this.vx, required this.vy, required this.radius, required this.hue, required this.opacity});
}
