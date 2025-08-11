import 'dart:math';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:bolove/generated/theme_provider.g.dart';

class SplashScreen extends StatefulWidget {
  final Future<void> Function() onReady;
  final Widget nextScreen;
  const SplashScreen({Key? key, required this.onReady, required this.nextScreen}) : super(key: key);

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _TextParticle {
  double x, y, vx, vy;
  double z, vz;          // <-- pozice a rychlost v ose Z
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
  // animátory
  late final AnimationController _enterController;       // přílet textu (scale + focus)
  late final AnimationController _explosionController;   // řízení rozpadového průběhu (0..1)
  late final AnimationController _plexusFadeController;  // fade plexusu (0..1)
  late final AnimationController _ticker;                // hlavní tick pro aktualizace

  // obsah
  final List<_PlexusParticle> _plexus = [];
  final List<_TextParticle> _textParticles = [];

  final Random _rnd = Random();
  Size _size = Size.zero;

  bool _showText = true;   // zobrazovat původní text (do doby, než začne rozpad)
  bool _exploded = false;  // už byl spuštěn rozpad?

  // nastavení
  static const int plexusCount = 80;
  static const double plexusMaxSpeed = 0.6;
  static const double lineDistance = 120.0;

  @override
  void initState() {
    super.initState();

    // přílet textu: scale 1.4 -> 1.0, blur 12 -> 0
    _enterController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );

    // explosion progress (řídí blur/opacity textových částic)
    _explosionController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    );

    // fade plexusu při ukončení (0..1)
    _plexusFadeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    );

    // ticker pro frame updates
    _ticker = AnimationController(vsync: this, duration: const Duration(days: 1));
    _ticker.addListener(_tick);
    _ticker.repeat();

    // Po prvním layoutu inicializujeme velikosti, plexus a předrenderujeme text -> částečky
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      // ⬇️ teď se animace příletu spustí až po vykreslení prvního framu
      _enterController.forward();

      _size = MediaQuery.of(context).size;
      _initPlexus();
      await _renderTextToParticlesPrecompute(); // naplní _textParticles
      await widget.onReady();
      _triggerExplosion(); // ihned spustíme rozpad + plexus fade
    });
  }


  // --- init plexus ---
  void _initPlexus() {
    _plexus.clear();

    final shapeType = _rnd.nextBool() ? 'heart' : 'chat'; // náhodný výběr tvaru
    if (shapeType == 'heart') {
      _initHeartPlexus();
    } else {
      _initChatBubblePlexus();
    }
  }

  void _initHeartPlexus() {
    final scale = 14.0; // větší než dříve
    final centerX = _size.width / 2 + (_rnd.nextDouble() - 0.5) * _size.width * 0.15;
    final centerY = _size.height / 2 + (_rnd.nextDouble() - 0.5) * _size.height * 0.15;

    for (int i = 0; i < plexusCount; i++) {
      // jen 8 % náhodně mimo tvar
      if (_rnd.nextDouble() < 0.08) {
        _plexus.add(_randomParticle());
        continue;
      }

      final t = _rnd.nextDouble() * pi * 2;
      final heartX = 16 * pow(sin(t), 3);
      final heartY = 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t);

      final jitterX = (_rnd.nextDouble() - 0.5) * 8; // menší rozptyl
      final jitterY = (_rnd.nextDouble() - 0.5) * 8;

      _plexus.add(_PlexusParticle(
        x: centerX + (heartX + jitterX) * scale,
        y: centerY - (heartY + jitterY) * scale,
        vx: (_rnd.nextDouble() - 0.5) * plexusMaxSpeed * 2,
        vy: (_rnd.nextDouble() - 0.5) * plexusMaxSpeed * 2,
        radius: 1.6 + _rnd.nextDouble() * 2.4,
        hue: 340 + _rnd.nextDouble() * 40, // růžovo-červené odstíny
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
      // 20 % částic úplně náhodně po ploše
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

// Pomocná metoda pro čistě náhodný bod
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



  // --- předvýpočet textových částic (bez rychlostí, z=0) ---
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
            ..shader =  LinearGradient(
              colors: [AppTheme.splash_screen.gradientTextStart, AppTheme.splash_screen.gradientTextEnd],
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
    // krok = 1 pro hustý rozpad; délku omezíme náhodným filtrem pro výkon (ale vysoká hustota)
    for (int y = 0; y < image.height; y++) {
      for (int x = 0; x < image.width; x++) {
        final idx = (y * image.width + x) * 4;
        final alpha = pixels[idx + 3];
        if (alpha > 0 && _rnd.nextDouble() < 0.9) { // 90% pixelů -> hodně částic
          final dx = (_size.width - image.width) / 2 + x.toDouble();
          final dy = (_size.height - image.height) / 2 + y.toDouble();
          final color = Color.fromARGB(255, pixels[idx], pixels[idx + 1], pixels[idx + 2]);
          // ukládáme částice s nulovou rychlostí a z=0; při rozpadnutí jim nastavíme vx/vy/vz
          _textParticles.add(_TextParticle(x: dx, y: dy, vx: 0, vy: 0, z: 0, vz: 0, opacity: 1.0, blur: 0.0, color: color));
        }
      }
    }
  }

  // --- spustit rozpad + plexus fade ---
  void _triggerExplosion() {
    if (_exploded) return;
    _exploded = true;

    // nastavíme rychlosti textových částic (náhodně ven) + odlet dozadu (vz < 0)
    for (final p in _textParticles) {
      final angle = _rnd.nextDouble() * 2 * pi;
      final speed = 0.6 + _rnd.nextDouble() * 3.0; // variabilní rychlost x/y
      p.vx = cos(angle) * speed;
      p.vy = sin(angle) * speed;
      p.vz = -(0.6 + _rnd.nextDouble() * 3.0); // odlet dozadu (negativní)
    }

    // zrychlíme plexus částice (malé zrychlení externě)
    for (final pp in _plexus) {
      pp.vx *= 1.8 + _rnd.nextDouble() * 1.5;
      pp.vy *= 1.8 + _rnd.nextDouble() * 1.5;
    }

    // skryjeme původní text (nyní se ukáže pouze prach)
    setState(() => _showText = false);

    // start explosion progress (řídí blur a opacity textových částic)
    _explosionController.forward(from: 0.0);

    // současně spustíme fade plexusu (plynulý)
    _plexusFadeController.forward(from: 0.0).whenComplete(() => _finishSplash());
  }

  // --- hlavní tick (aktualizace pozic) ---
  void _tick() {
    if (_size == Size.zero) return;

    // move plexus particles
    for (final p in _plexus) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 && p.vx < 0) p.vx = -p.vx;
      if (p.x > _size.width && p.vx > 0) p.vx = -p.vx;
      if (p.y < 0 && p.vy < 0) p.vy = -p.vy;
      if (p.y > _size.height && p.vy > 0) p.vy = -p.vy;
    }

    // move + update text particles (po spuštění explosionController se jejich blur/opacity mění)
    final progress = _explosionController.value.clamp(0.0, 1.0);
    for (final tp in _textParticles) {
      // přidáme pohyb ve všech 3 osách
      tp.x += tp.vx;
      tp.y += tp.vy;
      tp.z += tp.vz; // <-- odlet dozadu
      // opacity i blur stále řídí progress
      tp.opacity = (1.0 - progress).clamp(0.0, 1.0);
      tp.blur = progress * 6.0; // rozostření roste s pokrokem
    }

    // neodstraňujeme hned — necháme plexusFadeController rozhodnout o přechodu
    setState(() {});
  }

  void _finishSplash() {
    // přejdeme na další obrazovku (fade je v pushReplacement viz níže)
    Navigator.of(context).pushReplacement(PageRouteBuilder(
      transitionDuration: const Duration(milliseconds: 500),
      pageBuilder: (_, __, ___) => widget.nextScreen,
      transitionsBuilder: (_, anim, __, child) => FadeTransition(opacity: anim, child: child),
    ));
  }

  @override
  void dispose() {
    _enterController.dispose();
    _explosionController.dispose();
    _plexusFadeController.dispose();
    _ticker.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final goldenWidth = MediaQuery.of(context).size.width / 1.618;

    return Scaffold(
      backgroundColor: AppTheme.generic.background,
      body: Stack(children: [
        // Plexus (background) — používá fade controller pro plynulé zmizení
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

        // text particles (prášek) — vykreslí se pouze po spuštění rozpadu (_exploded == true)
        if (_exploded)
          Positioned.fill(child: CustomPaint(painter: _TextParticlePainter(_textParticles, explosionProgress: _explosionController.value))),

        // původní text — přijede z popředí a zaostří se (zůstane až do onReady)
        if (_showText)
          Center(
            child: AnimatedBuilder(
              animation: _enterController,
              builder: (context, child) {
                final v = _enterController.value.clamp(0.0, 1.0);
                final eased = Curves.easeOutBack.transform(v);
                final scale = 1.0 + (1.4 - 1.0) * (1 - eased); // start 1.4 -> 1.0
                final blur = (1 - eased) * 12.0; // start blurred -> sharp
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
                      colors: [AppTheme.splash_screen.gradientTextStart, AppTheme.splash_screen.gradientTextEnd],
                    ).createShader(Rect.fromLTWH(0, 0, 300, 0)),
                ),
              ),
            ),
          ),

        // copyright
        Positioned(bottom: 18, left: 0, right: 0, child: Center(child: Text('© BoLOVE', style: TextStyle(color: AppTheme.splash_screen.copyrightText, fontSize: 12)))),
      ]),
    );
  }
}

// PLEXUS painter (barvy + spojení + blur glow)
class _PlexusPainter extends CustomPainter {
  final List<_PlexusParticle> particles;
  final double lineDistance;
  final Color colorBase;
  _PlexusPainter({required this.particles, required this.lineDistance, required this.colorBase});

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    // jemné radiální pozadí z neonové barvy
    canvas.drawRect(rect, Paint()
      ..shader = RadialGradient(
        center: const Alignment(-0.5, -0.3),
        radius: 1.0,
        colors: [colorBase.withValues(alpha: 0.06), Colors.transparent],
      ).createShader(rect));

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
      // glow
      canvas.drawCircle(Offset(p.x, p.y), p.radius * 2.2, Paint()
        ..color = col.withValues(alpha: 0.12)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 12));
      // core
      canvas.drawCircle(Offset(p.x, p.y), p.radius, Paint()..color = col);
    }
  }

  @override
  bool shouldRepaint(covariant _PlexusPainter oldDelegate) => true;
}

// Text particle painter (prach) s blur + perspektivou (odlet dozadu)
class _TextParticlePainter extends CustomPainter {
  final List<_TextParticle> particles;
  final double explosionProgress;
  _TextParticlePainter(this.particles, {this.explosionProgress = 0.0});

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;
    // délka prostoru "hloubky" pro mapování z (0..-L) na scale
    const double L = 120.0;

    for (final p in particles) {
      // depth scale: když p.z klesá (negativní), scale klesá -> částice se zmenšují / ustupují
      final depthScale = ((L + p.z) / L).clamp(0.05, 1.0);
      final drawX = cx + (p.x - cx) * depthScale;
      final drawY = cy + (p.y - cy) * depthScale;
      final radius = (1.0 + (p.blur / 4.0)) * depthScale;
      final paint = Paint()..color = p.color.withValues(alpha: (p.opacity * depthScale).clamp(0.0, 1.0));
      if (p.blur > 0.1) paint.maskFilter = MaskFilter.blur(BlurStyle.normal, p.blur + (1.0 - depthScale) * 6.0);
      canvas.drawCircle(Offset(drawX, drawY), radius, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _TextParticlePainter oldDelegate) => true;
}
