sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/m/MessageToast",
  "sap/m/Input",
  "sap/m/ColumnListItem",
  "sap/m/Text"
], function (Controller, Filter, FilterOperator, MessageToast, Input, ColumnListItem, Text) {
  "use strict";

  return Controller.extend("gvtracker.gvtracker.controller.CustomerPurchaseBillDetailsDISPLAY", {

    onInit: function () {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("CustomerPurchaseBillDetailsDISPLAY")
        .attachPatternMatched(this._onRouteMatched, this);
    },

    _onRouteMatched: function (oEvent) {
      const oArgs = oEvent.getParameter("arguments");
      const sGvrNumber = decodeURIComponent(oArgs.gvrNumber || "");
      const sCustMobile = decodeURIComponent(oArgs.custMobile || "");
      const sTotalBillValue = decodeURIComponent(oArgs.totalBillValue || "");

      this.byId("idGvrNumberInput")?.setValue(sGvrNumber);
      this.byId("idCustMobileInput")?.setValue(sCustMobile);
     this.byId("idTotalBillValueInput")?.setValue(sTotalBillValue);

      if (sCustMobile) {
        this._loadCustomerBillsAndAttachments(sCustMobile, sGvrNumber);
      } else {
        MessageToast.show("No Customer Mobile Number found.");
      }
    },

    _bindCustBillTableByMobile: function (sCustMobile) {
      const aFilters = [new Filter("ZgvrCustMoblNo", FilterOperator.EQ, sCustMobile)];
      this._loadCustomerBillsAndAttachments(aFilters);
    },
    _loadCustomerBillsAndAttachments: function (sCustMobile, sGvrNumber) {
      const oModel = this.getView().getModel();
      const aFilters = [
        new sap.ui.model.Filter("ZgvrCustMoblNo", sap.ui.model.FilterOperator.EQ, sCustMobile),
        new sap.ui.model.Filter("ZgvrNoCi", sap.ui.model.FilterOperator.EQ, sGvrNumber)
      ];
      var oThis = this;
      var oTable = this.getView().byId("idDisplayTable");
      var oBinding = oTable.getBinding("items");
      oBinding.filter(new sap.ui.model.Filter(aFilters, true), "Application");
      oBinding.sort(new sap.ui.model.Sorter("Zzserialno", false));
    },

    onUpdateTableFinished: function (oEvent) {
      this.ImgURLSetArray = [];
      var Table = oEvent.getSource().getItems();
      var oThis = this;
      if (Table.length === 0) {
        // MessageBox.information(`No documents uploaded for this "${this.GVRNo}" GVR number.`, {
        //   title: "Information...",
        //   onClose: function () {
        //     oThis.onClosePress();
        //   }
        // });
        return;
      }
      var aCellData = [];
      for (let i = 0; i < Table.length; i++) {
        var oData = oEvent.getSource().getItems()[i].getBindingContext().getObject();
        aCellData.push(oData.ZgvrCustBillAmt);
        var ImgUrl = `/sap/opu/odata/sap/ZMM_GV_PROCESS_SRV/CustBillFileSet(ZgvrCustMoblNo='${oData.ZgvrCustMoblNo}',ZgvrCustBillSlNo='${oData.ZgvrCustBillSlNo}')/$value`;
        this.ImgURLSetArray.push({ ImgUrl: ImgUrl, BillSLNo: oData.ZgvrCustBillSlNo });
      }
      var oImageVBox = this.getView().byId("id.image");
      oImageVBox.removeAllItems();
      this.ImgURLSetArray.forEach((element) => {
        var oVBox = new sap.m.VBox({
          items: [
            new sap.m.Image({
              src: element.ImgUrl,
              height: "12rem",
            })
          ]
        });
        oImageVBox.addItem(oVBox);
      });
      this.ImgURLSetArray = [];
    },


    onNavBack: function () {
      const oRouter = this.getOwnerComponent().getRouter();
  oRouter.navTo("GiftIssuetoCustomerActivityDISPLAYScreen");
    }

  });
});
