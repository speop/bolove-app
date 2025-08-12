class LocationService {
  static final LocationService _instance = LocationService._internal();
  factory  LocationService() => _instance;

  LocationService._internal();
}