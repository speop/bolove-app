import 'dart:io';
import 'dart:convert';

const themeDir = 'lib/assets/theme';
const colorsOutput = 'lib/generated/theme_colors.g.dart';
const providerOutput = 'lib/generated/theme_provider.g.dart';
const fallbackTheme = 'dark'; // default fallback

void main() {
  final themesPath = Directory(themeDir);
  if (!themesPath.existsSync()) {
    print('❌ Theme directory not found: $themeDir');
    exit(1);
  }

  final themeFolders = themesPath
      .listSync()
      .whereType<Directory>()
      .map((d) => d.path.split(Platform.pathSeparator).last)
      .toList();

  final themeData = <String, Map<String, Map<String, dynamic>>>{};

  // Načtení JSONů
  for (final theme in themeFolders) {
    final files = Directory('$themeDir/$theme')
        .listSync()
        .whereType<File>()
        .where((f) => f.path.endsWith('.json'));

    for (final file in files) {
      final fileName = file.uri.pathSegments.last.split('.').first;
      final jsonMap =
      json.decode(file.readAsStringSync()) as Map<String, dynamic>;

      themeData.putIfAbsent(theme, () => {});
      themeData[theme]![fileName] = jsonMap;
    }
  }

  // Doplnění chybějících klíčů z fallbacku
  for (final theme in themeFolders) {
    if (theme == fallbackTheme) continue;

    final fallbackFiles = themeData[fallbackTheme] ?? {};
    themeData.putIfAbsent(theme, () => {});

    for (final fileName in fallbackFiles.keys) {
      themeData[theme]!.putIfAbsent(fileName, () => {});

      final fileMap = themeData[theme]![fileName]!;
      final fallbackMap = fallbackFiles[fileName]!;

      for (final entry in fallbackMap.entries) {
        fileMap.putIfAbsent(entry.key, () => entry.value);
      }
    }
  }

  // === Generování theme_colors.g.dart ===
  final colors = StringBuffer()
    ..writeln('// GENERATED CODE - DO NOT MODIFY BY HAND')
    ..writeln('// ignore_for_file: constant_identifier_names')
    ..writeln('')
    ..writeln('import \'package:flutter/material.dart\';')
    ..writeln('')
    ..writeln('class ConstHSVColor {')
    ..writeln('  final double alpha;')
    ..writeln('  final double hue;')
    ..writeln('  final double saturation;')
    ..writeln('  final double value;')
    ..writeln('')
    ..writeln('  const ConstHSVColor({')
    ..writeln('    required this.alpha,')
    ..writeln('    required this.hue,')
    ..writeln('    required this.saturation,')
    ..writeln('    required this.value,')
    ..writeln('  });')
    ..writeln('')
    ..writeln('  HSVColor toHSVColor() => HSVColor.fromAHSV(alpha, hue, saturation, value);')
    ..writeln('}')
    ..writeln('')
    ..writeln('abstract class AppThemeColorsInterface {');

  // Definice interface podle prvního tématu
  final firstTheme = themeData.keys.first;
  for (final fileName in themeData[firstTheme]!.keys) {
    final cleanName = _removeSuffix(fileName, '_colors');
    colors.writeln(
        '  ${_capitalize(cleanName)}ColorsInterface get $cleanName;');
  }
  colors.writeln('}\n');

  // Interface pro každou sekci
  for (final fileName in themeData[firstTheme]!.keys) {
    final cleanName = _removeSuffix(fileName, '_colors');
    colors.writeln(
        'abstract class ${_capitalize(cleanName)}ColorsInterface {');
    final colorsMap = themeData[firstTheme]![fileName]!;
    for (final entry in colorsMap.entries) {
      final type = _detectType(entry.value);
      colors.writeln('  $type get ${entry.key};');
    }
    colors.writeln('}\n');
  }

  // ThemeColors class + all map
  colors.writeln('class ThemeColors {');
  for (final theme in themeData.keys) {
    colors.writeln(
        '  static const ${_capitalize(theme)} = _${_capitalize(theme)}Colors();');
  }
  colors.writeln('');
  colors.writeln('  static final Map<String, AppThemeColorsInterface> all = {');
  for (final theme in themeData.keys) {
    colors.writeln("    '${theme.toLowerCase()}': ${_capitalize(theme)},");
  }
  colors.writeln('  };');
  colors.writeln('  const ThemeColors();');
  colors.writeln('}');

  // Theme classes
  for (final theme in themeData.keys) {
    colors.writeln(
        '\nclass _${_capitalize(theme)}Colors implements AppThemeColorsInterface {');
    final files = themeData[theme]!;
    for (final fileName in files.keys) {
      final cleanName = _removeSuffix(fileName, '_colors');
      colors.writeln(
          '  @override final ${_capitalize(cleanName)}ColorsInterface $cleanName = const _${_capitalize(theme)}_${_capitalize(cleanName)}Colors();');
    }
    colors.writeln('  const _${_capitalize(theme)}Colors();');
    colors.writeln('}');
  }

  // Component classes
  for (final theme in themeData.keys) {
    final files = themeData[theme]!;
    for (final fileName in files.keys) {
      final cleanName = _removeSuffix(fileName, '_colors');
      colors.writeln(
          '\nclass _${_capitalize(theme)}_${_capitalize(cleanName)}Colors implements ${_capitalize(cleanName)}ColorsInterface {');
      final colorsMap = files[fileName]!;
      for (final entry in colorsMap.entries) {
        final parsed = _parseColor(entry.value);
        if (parsed.startsWith('Color(')) {
          colors.writeln(
              '  @override final Color ${entry.key} = const $parsed;');
        } else if (parsed.startsWith('ConstHSVColor(')) {
          colors.writeln(
              '  @override final ConstHSVColor ${entry.key} = const $parsed;');
        }
      }
      colors.writeln('  const _${_capitalize(theme)}_${_capitalize(cleanName)}Colors();');
      colors.writeln('}');
    }
  }

  File(colorsOutput)
    ..createSync(recursive: true)
    ..writeAsStringSync(colors.toString());

  print('✅ Theme colors generated → $colorsOutput');

  // === Generování theme_provider.g.dart ===
  final provider = StringBuffer()
    ..writeln('// GENERATED CODE - DO NOT MODIFY BY HAND')
    ..writeln('')
    ..writeln('import \'package:flutter/material.dart\';')
    ..writeln('import \'theme_colors.g.dart\';')
    ..writeln('')
    ..writeln('enum AppThemeMode {')
    ..writeln('  system,')
    ..writeln('  light,')
    ..writeln('  dark,')
    ..writeln('}')
    ..writeln('')
    ..writeln('class ThemeProvider extends ChangeNotifier {')
    ..writeln('  static final ThemeProvider instance = ThemeProvider._internal();')
    ..writeln('  factory ThemeProvider() => instance;')
    ..writeln('  ThemeProvider._internal();')
    ..writeln('')
    ..writeln('  AppThemeMode _themeMode = AppThemeMode.system;')
    ..writeln('  AppThemeMode get themeMode => _themeMode;')
    ..writeln('')
    ..writeln('  void setTheme(AppThemeMode mode) {')
    ..writeln('    if (_themeMode != mode) {')
    ..writeln('      _themeMode = mode;')
    ..writeln('      notifyListeners();')
    ..writeln('    }')
    ..writeln('  }')
    ..writeln('')
    ..writeln('  ThemeMode get flutterThemeMode {')
    ..writeln('    switch (_themeMode) {')
    ..writeln('      case AppThemeMode.light: return ThemeMode.light;')
    ..writeln('      case AppThemeMode.dark: return ThemeMode.dark;')
    ..writeln('      case AppThemeMode.system: return ThemeMode.system;')
    ..writeln('    }')
    ..writeln('  }')
    ..writeln('')
    ..writeln('  AppThemeColorsInterface get currentColors {')
    ..writeln('    switch (_themeMode) {')
    ..writeln('      case AppThemeMode.light: return ThemeColors.Light;')
    ..writeln('      case AppThemeMode.dark: return ThemeColors.Dark;')
    ..writeln('      case AppThemeMode.system:')
    ..writeln('        final brightness = WidgetsBinding.instance.platformDispatcher.platformBrightness;')
    ..writeln('        return brightness == Brightness.dark ? ThemeColors.Dark : ThemeColors.Light;')
    ..writeln('    }')
    ..writeln('  }')
    ..writeln('')
    ..writeln('  AppThemeColorsInterface getColorsByName(String themeName) {')
    ..writeln('    final lower = themeName.toLowerCase();')
    ..writeln('    if (ThemeColors.all.containsKey(lower)) {')
    ..writeln('      return ThemeColors.all[lower]!;')
    ..writeln('    }')
    ..writeln('    final brightness = WidgetsBinding.instance.platformDispatcher.platformBrightness;')
    ..writeln('    return brightness == Brightness.dark ? ThemeColors.Dark : ThemeColors.Light;')
    ..writeln('  }')
    ..writeln('}')
    ..writeln('')
    ..writeln('class AppTheme {')
    ..writeln('  static AppThemeColorsInterface get _current => ThemeProvider.instance.currentColors;');

  // aliasy pro AppTheme.*
  for (final fileName in themeData[firstTheme]!.keys) {
    final cleanName = _removeSuffix(fileName, '_colors');
    provider.writeln(
        '  static ${_capitalize(cleanName)}ColorsInterface get $cleanName => _current.$cleanName;');
  }

  provider.writeln('}');

  File(providerOutput)
    ..createSync(recursive: true)
    ..writeAsStringSync(provider.toString());

  print('✅ Theme provider generated → $providerOutput');
}

String _parseColor(dynamic value) {
  if (value is String) {
    String cleanHex = value.replaceAll('#', '');
    if (cleanHex.length == 6) {
      cleanHex = 'FF$cleanHex';
    }
    return 'Color(0x$cleanHex)';
  }
  if (value is Map<String, dynamic>) {
    final hue = (value['hue'] ?? 0).toDouble();
    final saturation = (value['saturation'] ?? 0).toDouble();
    final v = (value['value'] ?? 0).toDouble();
    final alpha = (value['alpha'] ?? 1.0).toDouble();
    return 'ConstHSVColor(alpha: $alpha, hue: $hue, saturation: $saturation, value: $v)';
  }
  throw ArgumentError('Unsupported color format: $value');
}

String _removeSuffix(String name, String suffix) {
  return name.endsWith(suffix)
      ? name.substring(0, name.length - suffix.length)
      : name;
}

String _capitalize(String s) =>
    s.isEmpty ? s : '${s[0].toUpperCase()}${s.substring(1)}';

String _detectType(dynamic value) {
  if (value is String) return 'Color';
  if (value is Map<String, dynamic>) return 'ConstHSVColor';
  return 'dynamic';
}
