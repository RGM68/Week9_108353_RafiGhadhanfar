import { supabase } from "@/lib/supabase";
import { Camera } from "expo-camera";
import Constants from "expo-constants";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as MediaLibrary from "expo-media-library";
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type Coordinates = {
  latitude: number;
  longitude: number;
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function sendPushNotification(expoPushToken: string) {
  const message = {
    to: expoPushToken,
    sound: "default",
    title: "Original Title",
    body: "Body!!",
    data: { someData: "goesHere" },
  };

  (await fetch("https://exp.host/--/api/v2/push/send"),
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    });
}

function handleRegistrationError(errorMessage: string) {
  alert(errorMessage);
  throw new Error(errorMessage);
}

async function registerForPushNotificationsAsync() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#5fc296",
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    handleRegistrationError(
      "Permission not granted to get push token for push notification!",
    );
    return;
  }
  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;

  if (!projectId) {
    handleRegistrationError("Project ID not found");
  }

  try {
    const pushTokenString = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;
    console.log(pushTokenString);
    return pushTokenString;
  } catch (e: unknown) {
    handleRegistrationError(`${e}`);
  }
}

export default function Index() {
  const [image, setImage] = useState<string | null>(null);
  const [location, setLocation] = useState<Coordinates | null>(null);

  const [expoPushToken, setExpoPushToken] = useState("");
  const [notification, setNotification] = useState<
    Notifications.Notification | undefined
  >(undefined);

  useEffect(() => {
    registerForPushNotificationsAsync()
      .then((token) => setExpoPushToken(token ?? ""))
      .catch((error: any) => setExpoPushToken(`${error}`));

    const notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        setNotification(notification);
      },
    );

    const responseListener =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log(response);
      });

    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, []);

  const getCurrentLocation = async (): Promise<Coordinates | null> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      alert("Permission denied! Please allow location access.");
      return null;
    }

    const loc = await Location.getCurrentPositionAsync({});

    const coords = {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
    };
    setLocation(coords);

    return coords;
  };

  // Open Camera
  const openCamera = async () => {
    const permission = await Camera.requestCameraPermissionsAsync();
    if (!permission.granted) {
      alert("Camera permission is required!");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });
    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  // Open Gallery
  const openGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      alert("Gallery permission is required!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const saveImage = async () => {
    if (!image) {
      alert("No image selected!");
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      alert("Gallery permission is required!");
      return;
    }
    try {
      await MediaLibrary.saveToLibraryAsync(image);
      // alert("Saved to gallery!");
    } catch (error) {
      console.log(error);
      alert("Failed to save image");
    }
  };

  const uploadImageToSupabase = async (imageUri: string) => {
    try {
      //Convert image to blob
      // const response = await fetch(imageUri);
      // const blob = await response.blob();

      // Create unique filename
      const fileName = `photo_${Date.now()}.jpg`;

      const file = {
        uri: imageUri,
        name: fileName,
        type: "image/jpeg",
      } as any;

      const { error } = await supabase.storage
        .from("images")
        .upload(`camera/${fileName}`, file, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (error) throw error;

      // Get public URL
      const { data } = supabase.storage
        .from("images")
        .getPublicUrl(`camera/${fileName}`);

      return data.publicUrl;
    } catch (error: any) {
      console.log("Upload error:", error);
      Alert.alert("Error", error.message);
      return null;
    }
  };

  const addDataToSupabase = async () => {
    if (!image) {
      alert("No image selected!");
      return;
    }
    try {
      const imageUrl = await uploadImageToSupabase(image);
      const { error } = await supabase.from("photos").insert([
        {
          image_url: imageUrl,
          latitude: location?.latitude,
          longitude: location?.longitude,
        },
      ]);
      if (error) throw error;
      Alert.alert("Success", "Image and location saved to Supabase!");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleSaveImage = async () => {
    if (!image) {
      alert("No image selected!");
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      alert("Gallery permission is required!");
      return;
    }

    try {
      const coords = await getCurrentLocation();

      if (!coords) {
        throw new Error("Location not found");
      }

      await MediaLibrary.saveToLibraryAsync(image);

      // Upload image ke Supabase Storage
      const imageUrl = await uploadImageToSupabase(image);

      if (!imageUrl) {
        throw new Error("Upload failed, no URL returned");
      }

      // Insert data ke database
      const { error } = await supabase.from("photos").insert([
        {
          image_url: imageUrl,
          latitude: coords.latitude,
          longitude: coords.longitude,
        },
      ]);

      if (error) throw error;

      // Alert biasa
      Alert.alert("Success", "Image and location saved!");

      // NOTIFIKASI BERHASIL
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Data successfully saved",
          body:
            `Latitude: ${coords.latitude}\n` + `Longitude: ${coords.longitude}`,
        },
        trigger: null,
      });
    } catch (error: any) {
      console.log("Error saving image:", error);

      Alert.alert("Error", error.message);

      // NOTIFIKASI GAGAL
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Failed to save data",
          body:
            `${error.message}\n` +
            `Latitude: ${location?.latitude ?? "-"}\n` +
            `Longitude: ${location?.longitude ?? "-"}`,
        },
        trigger: null,
      });
    }
  };

  return (
    <View style={[styles.container]}>
      <Text style={styles.text}>Rafi Ghadhanfar Muhammad - 00000108353</Text>
      <TouchableOpacity onPress={openCamera}>
        <View style={styles.button}>
          <Text style={styles.buttonText}>Open Camera</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity onPress={openGallery}>
        <View style={styles.button}>
          <Text style={styles.buttonText}>Open Gallery</Text>
        </View>
      </TouchableOpacity>
      {image && (
        <>
          <Image
            source={{ uri: image }}
            style={styles.image}
            resizeMode="cover"
          />
          <TouchableOpacity
            onPress={() => {
              setImage(null);
            }}
          >
            <View style={[styles.button, { backgroundColor: "#ff2c2c" }]}>
              <Text style={styles.buttonText}>Clear Image</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSaveImage}>
            <View style={[styles.button, { backgroundColor: "#2c96ff" }]}>
              <Text style={styles.buttonText}>Save Image</Text>
            </View>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 24,
  },
  text: {
    marginBottom: 10,
    textAlign: "center",
  },
  button: {
    marginVertical: 5,
    minWidth: 150,
    padding: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ba70e3",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  image: {
    minWidth: "100%",
    minHeight: 200,
    aspectRatio: 4 / 3,
    marginVertical: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: "#ba70e3",
  },
});
