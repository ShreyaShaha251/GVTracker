sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/Dialog",
  "sap/m/Button",
  "sap/ui/core/HTML",
  "sap/m/Input",
  "sap/m/MessageToast",
  "sap/ui/unified/FileUploader",
  "sap/m/Link",
  "sap/m/Image",
  "sap/ui/model/json/JSONModel"
], function (Controller, Dialog, Button, HTML, Input, MessageToast, FileUploader, Link, Image, JSONModel) {
  "use strict";

  return Controller.extend("gvtracker.gvtracker.controller.CustomerPurchaseBillDetailsCREATEScreen", {

    onInit: function () {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("CustomerPurchaseBillDetailsCREATEScreen")
        .attachPatternMatched(this._onObjectMatched, this);
    },

    onBeforeRendering: function () {
      this.globalBillModel = this.getOwnerComponent().getModel("globalBillModel");
      this.globalBillModel.refresh(true);
    },

    onAfterRendering: function () {
      this.NewBill();
    },

    _onObjectMatched: function (oEvent) {
      const sMobile = oEvent.getParameter("arguments").mobileNo || "";
      const oInput = this.byId("idCustMob");
      if (oInput) oInput.setValue(sMobile);
    },

    NewBill: function () {
      const item = this.globalBillModel.getData().CustomerBills
      this.globalBillModel.getData().CustomerBills.push({
        SrNo: item.length + 1,
        BillNo: "",
        BillValue: "",
      });

      this.globalBillModel.getData().RandomNo.push({ RandomNo: "" })
      this.globalBillModel.updateBindings();
    },


    Deletebill: function () {
      const oTable = this.byId("idBillTable");
      const aSelected = oTable.getSelectedItems();

      if (aSelected.length === 0) {
        MessageToast.show("Please select a row to delete.");
        return;
      }


      const oSelectedItem = aSelected[0];

      const rowIndex = oTable.indexOfItem(oSelectedItem);
      const aBills = this.globalBillModel.getData().CustomerBills;
      const aRandom = this.globalBillModel.getData().RandomNo;


      aBills.splice(rowIndex, 1);
      aRandom.splice(rowIndex, 1);


      this.globalBillModel.refresh(true);

      MessageToast.show("Row deleted");
    }
    ,


    onBillInputChange: function (oEvent) {
      const oInput = oEvent.getSource();
      const oRow = oInput.getParent();
      const aCells = oRow.getCells();
      const sBillValue = aCells[2].getValue();

      const rowIndex = this.byId("idBillTable").indexOfItem(oRow);
      const aItems = this.globalBillModel.getData().CustomerBills

      aItems[rowIndex].BillValue = parseFloat(sBillValue) || 0;

      aCells[3].setEnabled(!!sBillValue);
      aCells[5].setEnabled(!!sBillValue);

      this.onRowSelect();
    },

    onRowSelect: function () {
      const oTable = this.byId("idBillTable");
      const aItems = this.globalBillModel.getData().CustomerBills
      const selected = oTable.getSelectedItems();

      let total = 0;
      selected.forEach(sel => {
        const idx = oTable.indexOfItem(sel);
        total += parseFloat(aItems[idx].BillValue) || 0;
      });
    },


    ontakePhoto: function (oEvent) {
      const that = this;
      const oRow = oEvent.getSource().getParent();
      const aCells = oRow.getCells();
      const rowIndex = this.byId("idBillTable").indexOfItem(oRow);
      this.rowIndex = this.byId("idBillTable").indexOfItem(oRow);

      this.fixedDialog = new Dialog({
        title: "Capture Photo",
        beginButton: new Button({
          text: "Capture",
          press: function () {
            const video = document.getElementById("player");
            const canvas = document.createElement("canvas");
            canvas.width = 320;
            canvas.height = 240;
            canvas.getContext("2d").drawImage(video, 0, 0);

            const imageData = canvas.toDataURL("image/png");

            that.fixedDialog.close();
            that._setImageToRow(imageData, aCells, rowIndex);
          }
        }),
        endButton: new Button({
          text: "Cancel",
          press: () => that.fixedDialog.close()
        }),
        content: [new HTML({
          content: "<video id='player' autoplay style='width:800px;height:600px;'></video>"
        })]
      });

      this.getView().addDependent(this.fixedDialog);

      this.fixedDialog.attachAfterOpen(function () {
        navigator.mediaDevices.getUserMedia({ video: true })
          .then(stream => document.getElementById("player").srcObject = stream)
          .catch(() => MessageToast.show("Camera not available"));
      });

      this.fixedDialog.open();
    },

    onUploadFile: function (oEvent) {
      const oRow = oEvent.getSource().getParent();
      const aCells = oRow.getCells();
      const rowIndex = this.byId("idBillTable").indexOfItem(oRow);

      const oTable = this.byId("idBillTable");
      const oModel = oTable.getModel("tableModel");
      const aItems = this.globalBillModel.getData().CustomerBills
      const RandomNo = this.globalBillModel.getData().RandomNo

      const oUploadedBox = aCells[6];
      const oPhotoBox = aCells[4];
      oPhotoBox.destroyItems();
      oUploadedBox.destroyItems();

      const that = this;

      const oUploader = new FileUploader({
        fileType: ["jpg"],
        change: function (evt) {
          const file = evt.getParameter("files")[0];
          if (file) {
            var id = jQuery.sap.uid();
            aItems[rowIndex].file = file;
            aItems[rowIndex].no = id;

            RandomNo[rowIndex].RandomNo = id

            oUploadedBox.addItem(new Link({
              text: file.name,
              href: "#"
            }));
            MessageToast.show("File selected: " + file.name);
          }
        }
      });
      oUploadedBox.addItem(oUploader);
    },

    onSubmit: function () {
      const sMobile = this.byId("idCustMob").getValue();
      if (!sMobile) {
        MessageToast.show("Enter mobile number");
        return;
      }
      this.getOwnerComponent().getModel("globalBillModel").BillTotal = this.byId("idTotalCustomerBill").getValue();
      MessageToast.show("File Uploaded Sucessfully");
      this.getOwnerComponent().getRouter().navTo('CustomerGiftIssuetoCustomerActivityCREATEScreen')
    },


    _setImageToRow: function (imageData, aCells, rowIndex) {
      const CustomerBills = this.globalBillModel.getData().CustomerBills;
      const RandomNo = this.globalBillModel.getData().RandomNo


      const byteString = atob(imageData.split(',')[1]);
      const buffer = new Uint8Array(byteString.length);

      for (let i = 0; i < byteString.length; i++) {
        buffer[i] = byteString.charCodeAt(i);
      }

      const blob = new Blob([buffer],
        { type: "image/png" });
      const file = new File([blob], `photo_${rowIndex + 1}.png`, { type: "image/png" });

      var id = jQuery.sap.uid();
      CustomerBills[rowIndex].file = file;
      CustomerBills[rowIndex].no = id;

      RandomNo[rowIndex].RandomNo = id

      const oVBox = aCells[4];
      const oUploadedBox = aCells[6];

      oVBox.destroyItems();
      oUploadedBox.destroyItems();

      oVBox.addItem(new sap.m.Image({
        src: imageData,
        width: "80px",
        height: "60px"
      }));

      oVBox.addItem(new sap.m.Text({
        text: "Sr.No: " + (rowIndex + 1)
      }));
    },

    onSelectionChange: function (oEvent) {
      const oTable = oEvent.getSource();
      const aSelectedItems = oTable.getSelectedItems();
      const aCustomerBills = this.globalBillModel.getData().CustomerBills;

      let total = 0;
      aSelectedItems.forEach(item => {
        const idx = oTable.indexOfItem(item);
        total += parseFloat(aCustomerBills[idx].BillValue) || 0;
      });

      this.byId("idTotalCustomerBill").setValue(total);
    },


    onCancel: function () {

      
      this.getOwnerComponent().getRouter()
        .navTo("CustomerGiftIssuetoCustomerActivityCREATEScreen");

    },

    clearPage: function () {
      this.byId("idTotalCustomerBill").setValue("");
      this.globalBillModel.getData().CustomerBills = [];
      this.globalBillModel.getData().RandomNo = [];
      this.byId("idCustMob").setValue("");
      this.byId("idBillTable").updateBindings();''
      this.globalBillModel.updateBindings();
    }

  });
});
