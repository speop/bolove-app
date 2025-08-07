import React, {useEffect, useState} from 'react';
import {Button, Layout, Text} from '@ui-kitten/components';
import {Alert, StyleSheet, TouchableOpacity, useWindowDimensions, View} from 'react-native';
import {useRouter} from 'expo-router';
import BackButton from "@/components/backButton";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import HeartLoader from "@/components/loader";
import {SafeImage} from "@/components/safeImage";
import {userProfileService} from "@/services/userProfileService";
import {UserProfileDto} from "@/dto/userProfileDto";
import RatingModal from "@/app/ratingModal";
import {InteractionType} from "@/dto/interactionDto";
import {interactionService} from "@/services/interactionService";
import useProfileStore from "@/store/useProfileStore";
import {profilePictureService} from "@/services/profilePictureService";
import {profile} from "@expo/fingerprint/build/utils/Profile";
import {locationService} from "@/services/locationService";

type Point = { x: number; y: number };

const AVATAR_SIZE = 60;
const AVATAR_SPACING = 5;

const MAX_IMAGES = 5;
const MAX_ATTEMPTS = 1000;

export default function SearchScreen() {
    const [positions, setPositions] = useState<Point[]>([]);
    const [selectedDiscover, setSelectedDiscover] = useState<UserProfileDto & { photo: string } | undefined>(undefined);
    const [modalVisible, setModalVisible] = useState<boolean>(false);
    const [loading, setLoading] = useState(false);
    const [loaderOpacity, setLoaderOpacity] = useState<number>(0.4);
    const [searchNextButtonVisible, setSearchNextButtonVisible] = useState(false);
    const [isInFestivalArea, setIsInFestivalArea] = useState(false);

    // Use zustand store to access and update external data
    const discoveredProfiles = useProfileStore(state => state.profiles);
    const setDiscoveredProfiles = useProfileStore(state => state.setProfiles);
    const resetDiscoveredProfilesSet = useProfileStore(state => state.reset);
    const removeProfile = useProfileStore(state => state.remove);

    const router = useRouter();

    const { width, height } = useWindowDimensions();
    const insets = useSafeAreaInsets();

    // Note: `safeWidth` is unexpectedly larger by 100px. This could be due to incorrect handling of the `insets` values,
    // so we need to subtract it
    const safeWidth = width - insets.left - insets.right - 100;
    const safeHeight = height - insets.top - insets.bottom - 200;

    const CENTER_X = safeWidth / 2;
    const CENTER_Y = safeHeight / 2;
    const PLACEMENT_AREA_WIDTH = safeWidth * 0.9;
    const PLACEMENT_AREA_HEIGHT = safeHeight * 0.9;

    const checkIfValidLocation = (location: Point, locations: Point[]) => {
        const topLeft: Point = { x: location.x - AVATAR_SPACING, y: location.y - AVATAR_SPACING };
        const bottomRight: Point = { x: location.x + AVATAR_SPACING + AVATAR_SIZE, y: location.y + AVATAR_SPACING + AVATAR_SIZE };

        for(let loc of locations) {
            const checkedTopLeft: Point = { x: loc.x - AVATAR_SPACING, y: loc.y - AVATAR_SPACING };
            const checkedBottomRight: Point = { x: loc.x + AVATAR_SPACING + AVATAR_SIZE, y: loc.y + AVATAR_SPACING + AVATAR_SIZE };

            const horizontalOverlap = Math.max(topLeft.x, checkedTopLeft.x) < Math.min(bottomRight.x, checkedBottomRight.x);
            const verticalOverlap = Math.max(topLeft.y, checkedTopLeft.y) < Math.min(bottomRight.y, checkedBottomRight.y);

            if (horizontalOverlap || verticalOverlap) return false;
        }

        //area for placement
        const areaTopLeft = {x: CENTER_X - PLACEMENT_AREA_WIDTH / 2, y: CENTER_Y - PLACEMENT_AREA_HEIGHT / 2};
        const areaBottomRight = {x: CENTER_X + PLACEMENT_AREA_WIDTH / 2, y: CENTER_Y + PLACEMENT_AREA_HEIGHT / 2};

        const isInsideArea = (
            Math.max(topLeft.x, areaTopLeft.x) <= Math.min(bottomRight.x, areaBottomRight.x) &&
            Math.max(topLeft.y, areaTopLeft.y) <= Math.min(bottomRight.y, areaBottomRight.y)
        );

        if (!isInsideArea) return false;

        /*
        //check if it is not in central hole
        const corners = [
            topLeft,
            { x: bottomRight.x, y: topLeft.y },
            { x: topLeft.x, y: bottomRight.y },
            bottomRight
        ];

        for (let corner of corners) {
            const distance = Math.sqrt(Math.pow(corner.x - CENTER_X, 2) + Math.pow(corner.y - CENTER_Y, 2));
            if (distance <= AVATAR_CENTER_CLEARANCE) return false;
        }
        //*/

        return true;
    }
    const generateExponentialRandom = (minValue: number, maxValue: number): number => {
        const lambda = 1;
        const random = -Math.log(Math.random()) / lambda;
        return Math.min(minValue + random * (maxValue - minValue), maxValue);
    }

    const generateAvatarPositions = (count: number) => {
        let positions: Point[] = [];

        const minX = CENTER_X - PLACEMENT_AREA_WIDTH / 2;
        const maxX = CENTER_X + PLACEMENT_AREA_WIDTH / 2 - AVATAR_SIZE;
        const minY = CENTER_Y - PLACEMENT_AREA_HEIGHT / 2;
        const maxY = CENTER_Y + PLACEMENT_AREA_HEIGHT / 2 - AVATAR_SIZE;

        for (let i = 0; i < count; i++) {
            let attempts = 0;
            let point: Point;

            do{
                point = { x: generateExponentialRandom(minX,maxX), y: generateExponentialRandom(minY, maxY) };
                if(checkIfValidLocation(point, positions)) break;

                // If a collision occurs, randomly flip one coordinate before generating a new point.
                if (Math.random() > 0.5) {
                    point.x = CENTER_X + (point.x - CENTER_X) * -1;
                } else {
                    point.y = CENTER_Y + (point.y - CENTER_Y) * -1;
                }
                if(checkIfValidLocation(point, positions)) break;
                attempts++;
            }while (attempts < MAX_ATTEMPTS);

            positions.push(point);
        }
        return positions;
    }

    const discoverUserAsync = async () => {
        setLoading(true);
        const allowedLocation = await locationService.isInFestivalArea();
        setIsInFestivalArea(allowedLocation);
        if(!allowedLocation) {
            setLoading(false);
            return;
        }

        resetDiscoveredProfilesSet();
        setSearchNextButtonVisible(false);
        const users = await userProfileService.discoverUserAsync();
        const ids = users.map((u) => u.id);
        const pictures = await profilePictureService.getProfilePictures(ids);

        const profiles = users.map(user => {
            const match = pictures.find(pic => pic.userId === user.id);
            return {
                ...user,
                photo: match?.base64Data ?? '',
            };
        });
        setDiscoveredProfiles(profiles);
        setSearchNextButtonVisible(true);
        setLoading(false);
    }

    const rateDiscoverAsync = async (interaction: InteractionType) => {
        setModalVisible(false);
        if (!selectedDiscover) return;

        interactionService.interact(selectedDiscover.id, interaction).catch(() => {})
        removeProfile(selectedDiscover)
        setSelectedDiscover(undefined);
        setLoading(false);
    }


    useEffect(() => {
        const newPositions = generateAvatarPositions(discoveredProfiles?.slice(0, MAX_IMAGES).length);
        setPositions(newPositions);
    },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [discoveredProfiles]);

    useEffect(() => {
        const handleInitialLoad = async () => {
            if (discoveredProfiles?.length < 1) await discoverUserAsync().catch(console.error);
            else {
                setLoading(true);
                try {
                    const allowedLocation = await locationService.isInFestivalArea();
                    setIsInFestivalArea(allowedLocation);
                } catch (error) {
                    console.error("Location check failed:", error);
                    setIsInFestivalArea(false);
                }
                setSearchNextButtonVisible(true);
                setLoading(false);
            }
        };

        handleInitialLoad().catch(console.error)
    }, []);


    useEffect(() => {
        setLoaderOpacity(loading ? 1 : 0.4);
    }, [loading]);


    return (
        <Layout style={styles.container}>
            <BackButton onPress={() => router.replace("/")} />
            <Layout style={styles.container}>
                <View style={styles.loaderContainer}>

                    <View style={{ position: 'absolute', zIndex: 1, width:300, height: 300, opacity: loaderOpacity}}>
                        <HeartLoader play={loading} />
                    </View>
                    {/* Show this message if discoveredProfiles is empty */}
                    {!isInFestivalArea  && !loading? (
                        <Layout style={styles.noProfilesContainer}>
                            <Text status="danger" category="h6">
                                🧭 Hups!{"\n\n"}
                                Tahle aplikace funguje jen ve festivalové zóně UNITED ve Vsetíně.{"\n\n"}
                            </Text>
                            <Text>
                                Pokud tam právě nejsi, budeme na tebe čekat! 🎉{"\n"}
                                Přijď a zažij objevování naživo 💫
                            </Text>
                        </Layout>
                    ) : discoveredProfiles?.length === 0 && !loading ? (
                        <Layout style={styles.noProfilesContainer}>
                            <Text style={styles.noProfilesText}>Nikoho jsme nenalezli, zkus to později! 😕</Text>
                        </Layout>
                    ) : (
                        discoveredProfiles?.slice(0, 5).map((profile, index) => {
                            const pos = positions[index] ?? { x: 0, y: 0 };
                            return (
                                <View
                                    key={profile.id}
                                    style={[styles.imageWrapper, { left: pos.x, top: pos.y, zIndex: 100 }]}>
                                    <TouchableOpacity onPress={() => {
                                        setSelectedDiscover(profile);
                                        setModalVisible(true);
                                    }}>
                                        <SafeImage base64={profile.photo} size={60} />
                                    </TouchableOpacity>
                                </View>
                            );
                        })
                    )}

                </View>
                <Layout style={styles.footer}>
                    {searchNextButtonVisible && (
                            <Button onPress={discoverUserAsync} style={styles.button}>
                                Vyhledat další
                            </Button>
                    )}
                </Layout>
            </Layout>
            <RatingModal opened={modalVisible}
                         invokeClose={() => setModalVisible(false)}
                         userProfile={selectedDiscover}
                         userProfilePhoto={selectedDiscover?.photo}
                         invokeLikeAsync={() => rateDiscoverAsync(InteractionType.Like)}
                         invokeDislikeAsync={() => rateDiscoverAsync(InteractionType.Dislike)} />
        </Layout>

    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: "transparent",
        flex: 1,
        padding: 20,
    },
    backButton: {
        marginTop: 10,
    },
    loaderContainer: {
        flex: 1,
        height: "100%",
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
        backgroundColor: "transparent",
    },
    imageWrapper: {
        position: 'absolute',
    },
    footer: {
        backgroundColor: "transparent",
        padding: 20,
        justifyContent: 'center',
        alignItems: 'center',
        height: 100,
    },
    button: {
        borderRadius: 25,
        paddingHorizontal: 24,
    },
    noProfilesContainer: {
        flex: 1,
        justifyContent: 'center',
        zIndex: 2,
        alignItems: 'center',
        marginTop: 20, // Optional margin for spacing
        backgroundColor: "transparent",
    },
    noProfilesText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#444',
        textAlign: 'center',
    },
});
