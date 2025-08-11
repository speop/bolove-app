// lib/config/app_config.dart
enum Environment { dev, stage, prod }

class AppConfig{
  static const String env = String.fromEnvironment('ENV', defaultValue: 'prod');

  static String get apiBaseUrl {
    switch (env) {
      case 'dev':
      case 'stage':
        return 'http://localhost:5577';
      case 'prod':
      default:
        return 'https://api.unilove.app.boapps.cz';
    }
  }
}