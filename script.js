
// =====================================
// SUPABASE CONFIGURATION
// =====================================

const SUPABASE_URL = "https://jbtxrigxhaappjrismbn.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable__TLDrPPl382VCYijqLy7DQ_Zvi_4yAd";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


// =====================================
// SAVE NAME TO SUPABASE
// =====================================

async function saveCampaignName() {

    const nameInput = document.getElementById("participantName");

    const participantName = nameInput.value.trim();

    if (!participantName) {
        alert("Please enter your name first!");
        return false;
    }

    const { error } = await supabaseClient
        .from("campaign_name_submissions")
        .insert([
            {
                name: participantName
            }
        ]);

    if (error) {
        console.error("Supabase Error:", error);

        alert("Could not save your name. Please try again.");

        return false;
    }

    console.log("Name successfully saved!");

    return true;
}


const canvasEl = document.getElementById("posterCanvas");
const fabricCanvas = new fabric.Canvas("posterCanvas", {
  preserveObjectStacking: true,
  selection: false,
  enableRetinaScaling: false, // <-- THIS FIXES THE SHRINKING TEMPLATE ISSUE!
  allowTouchScrolling: true,
});

// Global Variables
let uploadedImage;
let cropper;
let templateObj;
let lastCropData = null;

const posterCropRatio = 4 / 5;

// DOM Elements
const cropModal = document.getElementById("cropModal");
const cropImage = document.getElementById("cropImage");
const closeCropModal = document.getElementById("closeCropModal");
const cropBtn = document.getElementById("cropBtn");
const fileInput = document.getElementById("upload");
const reCropBtn = document.getElementById("reCropBtn");
const shareWhatsAppBtn = document.getElementById("shareWhatsAppBtn");
const participantNameInput = document.getElementById("participantName");
let participantNameText = null;

// Update the name displayed on the generated poster as the user types.
function updateParticipantName() {
  const name = participantNameInput.value.trim();

  if (!name) {
    if (participantNameText) {
      fabricCanvas.remove(participantNameText);
      participantNameText = null;
      fabricCanvas.renderAll();
    }
    return;
  }

  if (!participantNameText) {
    participantNameText = new fabric.Textbox(name, {
      left: fabricCanvas.getWidth() / 2,
      top: 1360,
      originX: "center",
      originY: "center",
      width: fabricCanvas.getWidth() - 140,
      textAlign: "center",
      fontFamily: "Arial",
      fontSize: 42,
      fontWeight: "bold",
      fill: "#ffffff",
      strokeWidth: 0,
      shadow: null,
      selectable: false,
      evented: false,
    });
    fabricCanvas.add(participantNameText);
  } else {
    participantNameText.set("text", name);
  }

  fabricCanvas.bringToFront(participantNameText);
  fabricCanvas.renderAll();
}

participantNameInput.addEventListener("input", updateParticipantName);

// 1. Listen for file upload
fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  document.getElementById("fileName").textContent = file
    ? file.name
    : "No file chosen";

  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (event) {
    cropImage.src = event.target.result;
    cropModal.classList.add("active");

    if (cropper) {
      cropper.destroy();
    }

    lastCropData = null;

    cropper = new Cropper(cropImage, {
      aspectRatio: posterCropRatio,
      viewMode: 1,
      autoCropArea: 0.9,
      minCropBoxWidth: 100,
      minCropBoxHeight: 100,
    });
  };
  reader.readAsDataURL(file);
  e.target.value = "";
});

// 2. Close Modal Logic
closeCropModal.addEventListener("click", () => {
  cropModal.classList.remove("active");
  if (cropper) cropper.destroy();
});

// 3. Handle Crop & Apply Button
cropBtn.addEventListener("click", () => {
  if (!cropper) return;

  lastCropData = cropper.getData();

  // Show BOTH the Edit Crop and WhatsApp buttons
  reCropBtn.style.display = "inline-block";
  shareWhatsAppBtn.style.display = "inline-block";

  const croppedCanvas = cropper.getCroppedCanvas({
    width: 800,
  });

  const croppedDataUrl = croppedCanvas.toDataURL("image/png");

  fabric.Image.fromURL(croppedDataUrl, function (img) {
    img.set({
      left: fabricCanvas.getWidth() / 2,
      top: fabricCanvas.getHeight() / 2 + 78,
      originX: "center",
      originY: "center",
      selectable: false,
      evented: false,
    });

    const scaleFactor = (fabricCanvas.getWidth() * 0.48) / img.width;
    img.scale(scaleFactor);

    if (uploadedImage) fabricCanvas.remove(uploadedImage);

    uploadedImage = img;
    fabricCanvas.add(uploadedImage);

    // Z-Index Layering: Photo back, Template middle
    fabricCanvas.sendToBack(uploadedImage);
    if (templateObj) {
      templateObj.bringToFront();
    }
    if (participantNameText) {
      fabricCanvas.bringToFront(participantNameText);
    }

    fabricCanvas.renderAll();
  });

  cropModal.classList.remove("active");
  cropper.destroy();
});

// 4. Handle Edit Crop (Re-crop) Button
reCropBtn.addEventListener("click", () => {
  cropModal.classList.add("active");

  if (cropper) {
    cropper.destroy();
  }

  cropper = new Cropper(cropImage, {
    aspectRatio: posterCropRatio,
    viewMode: 1,
    autoCropArea: 0.9,
    minCropBoxWidth: 100,
    minCropBoxHeight: 100,
    ready: function () {
      if (lastCropData) {
        cropper.setData(lastCropData);
      }
    },
  });
});

// 5. Load Template (Watermark code removed entirely)
const template = new Image();
template.src = "templatefinal.png";

template.onload = () => {
  fabricCanvas.setWidth(template.width);
  fabricCanvas.setHeight(template.height);

  templateObj = new fabric.Image(template, {
    left: 0,
    top: 0,
    selectable: false,
    evented: false,
  });

  fabricCanvas.add(templateObj);
  fabricCanvas.bringToFront(templateObj);
  if (participantNameText) {
    fabricCanvas.bringToFront(participantNameText);
  }
};

// 6. Download button

document.getElementById("downloadBtn").addEventListener("click", async () => {

    // Save participant name first
    const saved = await saveCampaignName();

    if (!saved) return;

    // EXISTING DOWNLOAD LOGIC
    const link = document.createElement("a");

    link.download = "poster.png";

    link.href = fabricCanvas.toDataURL({
        format: "png"
    });

    link.click();

});


// 7. WhatsApp Share Feature
// shareWhatsAppBtn.addEventListener("click", async () => {
//   fabricCanvas.discardActiveObject();
//   fabricCanvas.renderAll();

//   const shareText = "ഞാനും പങ്കാളിയാവും!!";

//   if (navigator.share) {
//     try {
//       const dataUrl = fabricCanvas.toDataURL({ format: "png" });
//       const blob = await (await fetch(dataUrl)).blob();
//       const file = new File([blob], "my-poster.png", { type: "image/png" });

//       if (navigator.canShare && navigator.canShare({ files: [file] })) {
//         await navigator.share({
//           title: "My Poster",
//           text: shareText,
//           files: [file],
//         });
//       } else {
//         window.open(
//           `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`,
//           "_blank",
//         );
//       }
//     } catch (error) {
//       console.log("Share canceled or failed:", error);
//     }
//   } else {
//     alert(
//       "Direct image sharing isn't supported on this browser. You can download the poster and send it manually!",
//     );
//     window.open(
//       `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`,
//       "_blank",
//     );
//   }
// });

// 7. WhatsApp Share Feature
shareWhatsAppBtn.addEventListener("click", async () => {

  // Save participant name to Supabase
  // Start saving immediately without delaying the native share action
  const savePromise = saveCampaignName();

  fabricCanvas.discardActiveObject();
  fabricCanvas.renderAll();

  const shareText = "ഞാനും പങ്കാളിയാവും!!";

  if (navigator.share) {
    try {
      const dataUrl = fabricCanvas.toDataURL({ format: "png" });
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], "my-poster.png", {
        type: "image/png"
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "My Poster",
          text: shareText,
          files: [file],
        });
      } else {
        window.open(
          `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`,
          "_blank",
        );
      }

    } catch (error) {
      console.log("Share canceled or failed:", error);
    }

  } else {
    alert(
      "Direct image sharing isn't supported on this browser. You can download the poster and send it manually!",
    );

    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`,
      "_blank",
    );
  }

  // Wait for Supabase submission to finish
  const saved = await savePromise;

  if (saved) {
    console.log("Participant name saved to Supabase!");
  }

});

