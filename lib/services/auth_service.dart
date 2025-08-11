import 'package:dio/dio.dart';
import '../config/app_config.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';


class AuthService{
  final Dio _dio = Dio(BaseOptions(baseUrl: '${AppConfig.apiBaseUrl}/auth'));
  final _storage = const FlutterSecureStorage();

  Future<String?> registerCustom(String email, String password) async{
    final response = await _dio.post("/register", data: {
      "email": email,
      "password": password,
    });
  }

  Future<String?> getToken() async {
    return await _storage.read(key: "auth_token");
  }
}