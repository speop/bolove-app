module.exports = function (api) {
    api.cache(true);

    return {
        presets: ['babel-preset-expo'],
        plugins: [
            [
                'transform-inline-environment-variables',
                {
                    include: ['APP_ENV'] // ❗ pouze APP_ENV, nesahat na ostatní jako EXPO_OS
                }
            ]
        ]
    };
};
