import React, { useRef, useEffect } from "react";
import LottieView from "lottie-react-native";

type HeartLoaderProps = {
    play?: boolean;
};

    export default function HeartLoader({ play = true }: HeartLoaderProps) {
    const animationRef = useRef<LottieView | null>(null);

    useEffect(() => {
        if (animationRef.current) {
            if (play) animationRef.current.play();
            else {
                animationRef.current.pause();
                animationRef.current.reset();
            }
        }
    }, [play, animationRef]);

    return (
        <LottieView
            ref={animationRef}
            source={require("../assets/heartLoader.json")}
            style={{ width: "100%", height: "100%" }}
            loop={play}
        />
    );
}
