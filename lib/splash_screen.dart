import 'dart:math';
import 'dart:ui';
import 'package:flutter/widgets.dart';
import 'package:bolove/generated/theme_provider.g.dart';

import 'UI/components/custom_dialog.dart';

class SplashScreen extends StatefulWidget {
  final Future<void> Function() onReady;
  final Widget? nextScreen;
  const SplashScreen({Key? key, required this.onReady, required this.nextScreen}) : super(key: key);

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _TextParticle {
  double x, y, vx, vy;
  double z, vz;
  double opacity;
  double blur;
  final Color color;
  _TextParticle({
    required this.x,
    required this.y,
    required this.vx,
    required this.vy,
    this.z = 0.0,
    this.vz = 0.0,
    required this.opacity,
    required this.blur,
    required this.color,
  });
}

class _PlexusParticle {
  double x, y, vx, vy, radius, hue;
  double opacity;
  _PlexusParticle({
    required this.x,
    required this.y,
    required this.vx,
    required this.vy,
    required this.radius,
    required this.hue,
    required this.opacity,
  });
}

class _SplashScreenState extends State<SplashScreen> with TickerProviderStateMixin {
  late final AnimationController _enterController;
  late final AnimationController _explosionController;
  late final AnimationController _plexusFadeController;
  late final AnimationController _ticker;

  final List<_PlexusParticle> _plexus = [];
  final List<_TextParticle> _textParticles = [];

  final Random _rnd = Random();
  Size _size = Size.zero;

  bool _showText = true;
  bool _exploded = false;

  static const int plexusCount = 80;
  static const double plexusMaxSpeed = 0.6;
  static const double lineDistance = 120.0;

  @override
  void initState() {
    super.initState();

    _enterController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );

    _explosionController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    );

    _plexusFadeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    );

    _ticker = AnimationController(vsync: this, duration: const Duration(days: 1));
    _ticker.addListener(_tick);
    _ticker.repeat();

    WidgetsBinding.instance.addPostFrameCallback((_) async {
      _enterController.forward();
      _size = MediaQuery.of(context).size;
      _initPlexus();
      await _renderTextToParticlesPrecompute();
      await widget.onReady();
      _triggerExplosion();
    });
  }

  void _initPlexus() {
    _plexus.clear();
    final shapeType = _rnd.nextBool() ? 'heart' : 'chat';
    if (shapeType == 'heart') {
      _initHeartPlexus();
    } else {
      _initChatBubblePlexus();
    }
  }

  void _initHeartPlexus() {
    final scale = 14.0;
    final centerX = _size.width / 2 + (_rnd.nextDouble() - 0.5) * _size.width * 0.15;
    final centerY = _size.height / 2 + (_rnd.nextDouble() - 0.5) * _size.height * 0.15;

    for (int i = 0; i < plexusCount; i++) {
      if (_rnd.nextDouble() < 0.08) {
        _plexus.add(_randomParticle());
        continue;
      }
      final t = _rnd.nextDouble() * pi * 2;
      final heartX = 16 * pow(sin(t), 3);
      final heartY = 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t);
      final jitterX = (_rnd.nextDouble() - 0.5) * 8;
      final jitterY = (_rnd.nextDouble() - 0.5) * 8;

      _plexus.add(_PlexusParticle(
        x: centerX + (heartX + jitterX) * scale,
        y: centerY - (heartY + jitterY) * scale,
        vx: (_rnd.nextDouble() - 0.5) * plexusMaxSpeed * 2,
        vy: (_rnd.nextDouble() - 0.5) * plexusMaxSpeed * 2,
        radius: 1.6 + _rnd.nextDouble() * 2.4,
        hue: 340 + _rnd.nextDouble() * 40,
        opacity: 1.0,
      ));
    }
  }

  void _initChatBubblePlexus() {
    final bubbleWidth = 200.0;
    final bubbleHeight = 140.0;
    final centerX = _size.width / 2 + (_rnd.nextDouble() - 0.5) * _size.width * 0.3;
    final centerY = _size.height / 2 + (_rnd.nextDouble() - 0.5) * _size.height * 0.3;

    final path = Path()
      ..addRRect(RRect.fromRectAndRadius(
        Rect.fromCenter(center: Offset(centerX, centerY), width: bubbleWidth, height: bubbleHeight),
        const Radius.circular(20),
      ))
      ..moveTo(centerX - 40, centerY + bubbleHeight / 2)
      ..relativeLineTo(20, 30)
      ..relativeLineTo(40, -30);

    final metrics = path.computeMetrics().toList();
    for (int i = 0; i < plexusCount; i++) {
      if (_rnd.nextDouble() < 0.2) {
        _plexus.add(_randomParticle());
        continue;
      }
      final m = metrics[_rnd.nextInt(metrics.length)];
      final pos = m.getTangentForOffset(_rnd.nextDouble() * m.length)!.position;
      final jitter = Offset((_rnd.nextDouble() - 0.5) * 20, (_rnd.nextDouble() - 0.5) * 20);

      _plexus.add(_PlexusParticle(
        x: pos.dx + jitter.dx,
        y: pos.dy + jitter.dy,
        vx: (_rnd.nextDouble() - 0.5) * plexusMaxSpeed * 2,
        vy: (_rnd.nextDouble() - 0.5) * plexusMaxSpeed * 2,
        radius: 1.6 + _rnd.nextDouble() * 2.4,
        hue: 180 + _rnd.nextDouble() * 40,
        opacity: 1.0,
      ));
    }
  }

  _PlexusParticle _randomParticle() {
    final angle = _rnd.nextDouble() * 2 * pi;
    final speed = _rnd.nextDouble() * plexusMaxSpeed;
    return _PlexusParticle(
      x: _rnd.nextDouble() * _size.width,
      y: _rnd.nextDouble() * _size.height,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      radius: 1.6 + _rnd.nextDouble() * 2.4,
      hue: 280 + _rnd.nextDouble() * 80,
      opacity: 1.0,
    );
  }

  Future<void> _renderTextToParticlesPrecompute() async {
    final text = 'BoLOVE';
    const double fontSize = 56;
    final painter = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(
          fontSize: fontSize,
          fontWeight: FontWeight.w900,
          letterSpacing: 6,
          foreground: Paint()
            ..shader = LinearGradient(
              colors: [
                AppTheme.splash_screen.gradientTextStart,
                AppTheme.splash_screen.gradientTextEnd
              ],
            ).createShader(Rect.fromLTWH(0, 0, 300, 0)),
        ),
      ),
      textDirection: TextDirection.ltr,
      textAlign: TextAlign.center,
    )..layout();

    final recorder = PictureRecorder();
    final canvas = Canvas(recorder);
    painter.paint(canvas, Offset.zero);
    final picture = recorder.endRecording();

    final image = await picture.toImage(painter.width.ceil(), painter.height.ceil());
    final byteData = await image.toByteData(format: ImageByteFormat.rawRgba);
    if (byteData == null) return;
    final pixels = byteData.buffer.asUint8List();

    _textParticles.clear();
    for (int y = 0; y < image.height; y++) {
      for (int x = 0; x < image.width; x++) {
        final idx = (y * image.width + x) * 4;
        final alpha = pixels[idx + 3];
        if (alpha > 0 && _rnd.nextDouble() < 0.9) {
          final dx = (_size.width - image.width) / 2 + x.toDouble();
          final dy = (_size.height - image.height) / 2 + y.toDouble();
          final color = Color.fromARGB(255, pixels[idx], pixels[idx + 1], pixels[idx + 2]);
          _textParticles.add(_TextParticle(
            x: dx,
            y: dy,
            vx: 0,
            vy: 0,
            z: 0,
            vz: 0,
            opacity: 1.0,
            blur: 0.0,
            color: color,
          ));
        }
      }
    }
  }

  void _triggerExplosion() {
    if (_exploded) return;
    _exploded = true;

    for (final p in _textParticles) {
      final angle = _rnd.nextDouble() * 2 * pi;
      final speed = 0.6 + _rnd.nextDouble() * 3.0;
      p.vx = cos(angle) * speed;
      p.vy = sin(angle) * speed;
      p.vz = -(0.6 + _rnd.nextDouble() * 3.0);
    }

    for (final pp in _plexus) {
      pp.vx *= 1.8 + _rnd.nextDouble() * 1.5;
      pp.vy *= 1.8 + _rnd.nextDouble() * 1.5;
    }

    setState(() => _showText = false);
    _explosionController.forward(from: 0.0);
    _plexusFadeController.forward(from: 0.0).whenComplete(() => _finishSplash());
  }

  void _tick() {
    if (_size == Size.zero) return;

    for (final p in _plexus) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 && p.vx < 0) p.vx = -p.vx;
      if (p.x > _size.width && p.vx > 0) p.vx = -p.vx;
      if (p.y < 0 && p.vy < 0) p.vy = -p.vy;
      if (p.y > _size.height && p.vy > 0) p.vy = -p.vy;
    }

    final progress = _explosionController.value.clamp(0.0, 1.0);
    for (final tp in _textParticles) {
      tp.x += tp.vx;
      tp.y += tp.vy;
      tp.z += tp.vz;
      tp.opacity = (1.0 - progress).clamp(0.0, 1.0);
      tp.blur = progress * 6.0;
    }
    setState(() {});
  }

  void _finishSplash() {
    if (widget.nextScreen == null) {
      CustomDialog.show(context: context, message: 'Něco se nepovedlo');
      return;
    }

    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 500),
        pageBuilder: (_, __, ___) => widget.nextScreen!,
        transitionsBuilder: (_, anim, __, child) =>
            FadeTransition(opacity: anim, child: child),
      ),
    );
  }


  @override
  void dispose() {
    _enterController.dispose();
    _explosionController.dispose();
    _plexusFadeController.dispose();
    _ticker.dispose();
    super.dispose();
  }

  double _easeOutBack(double t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * pow(t - 1, 3) + c1 * pow(t - 1, 2);
  }

  @override
  Widget build(BuildContext context) {
    final goldenWidth = MediaQuery.of(context).size.width / 1.618;

    return ColoredBox(
      color: AppTheme.generic.background,
      child: Stack(children: [
        Positioned.fill(
          child: AnimatedBuilder(
            animation: _plexusFadeController,
            builder: (context, child) {
              final fade = (1.0 - _plexusFadeController.value).clamp(0.0, 1.0);
              return Opacity(
                opacity: fade,
                child: CustomPaint(
                  painter: _PlexusPainter(
                    particles: _plexus,
                    lineDistance: lineDistance,
                    colorBase: AppTheme.splash_screen.plexusBase,
                  ),
                ),
              );
            },
          ),
        ),
        if (_exploded)
          Positioned.fill(
            child: CustomPaint(
              painter: _TextParticlePainter(
                _textParticles,
                explosionProgress: _explosionController.value,
              ),
            ),
          ),
        if (_showText)
          Center(
            child: AnimatedBuilder(
              animation: _enterController,
              builder: (context, child) {
                final v = _enterController.value.clamp(0.0, 1.0);
                final eased = _easeOutBack(v);
                final scale = 1.0 + (1.4 - 1.0) * (1 - eased);
                final blur = (1 - eased) * 12.0;
                final opacity = eased.clamp(0.0, 1.0);
                return SizedBox(
                  width: goldenWidth,
                  child: Opacity(
                    opacity: opacity,
                    child: ImageFiltered(
                      imageFilter: ImageFilter.blur(sigmaX: blur, sigmaY: blur),
                      child: Transform.scale(scale: scale, child: child),
                    ),
                  ),
                );
              },
              child: Text(
                'BoLOVE',
                textAlign: TextAlign.center,
                maxLines: 1,
                softWrap: false,
                style: TextStyle(
                  fontSize: 56,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 6,
                  foreground: Paint()
                    ..shader = LinearGradient(
                      colors: [
                        AppTheme.splash_screen.gradientTextStart,
                        AppTheme.splash_screen.gradientTextEnd
                      ],
                    ).createShader(Rect.fromLTWH(0, 0, 300, 0)),
                ),
              ),
            ),
          ),
        Positioned(
          bottom: 18,
          left: 0,
          right: 0,
          child: Center(
            child: Text(
              '© BoLOVE',
              style: TextStyle(
                color: AppTheme.splash_screen.copyrightText,
                fontSize: 12,
              ),
            ),
          ),
        ),
      ]),
    );
  }
}

class _PlexusPainter extends CustomPainter {
  final List<_PlexusParticle> particles;
  final double lineDistance;
  final Color colorBase;
  _PlexusPainter({required this.particles, required this.lineDistance, required this.colorBase});

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    canvas.drawRect(
      rect,
      Paint()
        ..shader = RadialGradient(
          center: const Alignment(-0.5, -0.3),
          radius: 1.0,
          colors: [colorBase.withValues(alpha: 0.06), const Color(0x00000000)],
        ).createShader(rect),
    );

    final linePaint = Paint()..style = PaintingStyle.stroke..strokeWidth = 0.9;

    for (int i = 0; i < particles.length; i++) {
      for (int j = i + 1; j < particles.length; j++) {
        final a = particles[i], b = particles[j];
        final dx = a.x - b.x, dy = a.y - b.y;
        final distSq = dx * dx + dy * dy;
        if (distSq <= lineDistance * lineDistance) {
          final t = 1 - (sqrt(distSq) / lineDistance);
          linePaint.color = colorBase.withValues(alpha: (t * 0.6).clamp(0.0, 0.6));
          canvas.drawLine(Offset(a.x, a.y), Offset(b.x, b.y), linePaint);
        }
      }
    }

    for (final p in particles) {
      var hsv = AppTheme.splash_screen.plexusHSV;
      final col = HSVColor.fromAHSV(hsv.alpha, p.hue % 360, hsv.saturation, hsv.value).toColor();
      canvas.drawCircle(
        Offset(p.x, p.y),
        p.radius * 2.2,
        Paint()
          ..color = col.withValues(alpha: 0.12)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 12),
      );
      canvas.drawCircle(Offset(p.x, p.y), p.radius, Paint()..color = col);
    }
  }

  @override
  bool shouldRepaint(covariant _PlexusPainter oldDelegate) => true;
}

class _TextParticlePainter extends CustomPainter {
  final List<_TextParticle> particles;
  final double explosionProgress;
  _TextParticlePainter(this.particles, {this.explosionProgress = 0.0});

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;
    const double L = 120.0;

    for (final p in particles) {
      final depthScale = ((L + p.z) / L).clamp(0.05, 1.0);
      final drawX = cx + (p.x - cx) * depthScale;
      final drawY = cy + (p.y - cy) * depthScale;
      final radius = (1.0 + (p.blur / 4.0)) * depthScale;
      final paint = Paint()..color = p.color.withValues(alpha: (p.opacity * depthScale).clamp(0.0, 1.0));
      if (p.blur > 0.1) {
        paint.maskFilter = MaskFilter.blur(BlurStyle.normal, p.blur + (1.0 - depthScale) * 6.0);
      }
      canvas.drawCircle(Offset(drawX, drawY), radius, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _TextParticlePainter oldDelegate) => true;
}
