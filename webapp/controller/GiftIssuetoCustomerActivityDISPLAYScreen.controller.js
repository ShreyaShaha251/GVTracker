sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/core/format/DateFormat",
  "sap/m/MessageToast",
  "sap/ui/core/routing/History"
], function (Controller, DateFormat, MessageToast, History) {
  "use strict";

  return Controller.extend("gvtracker.gvtracker.controller.GiftIssuetoCustomerActivityDISPLAYScreen", {

    onInit: function () {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("GiftIssuetoCustomerActivityDISPLAYScreen")
        .attachPatternMatched(this._onObjectMatched, this);


         const oList = this.byId("idGvrList");
  const oBinding = oList.getBinding("items");

  if (oBinding) {
    const oFilter = new sap.ui.model.Filter({
      path: "GvrNo",
      operator: sap.ui.model.FilterOperator.StartsWith,
      value1: "1"
    });

    oBinding.filter([oFilter]);
  }
    },

    _onObjectMatched: function (oEvent) {
      const sGvrNo = decodeURIComponent(oEvent.getParameter("arguments").gvrNo);
      const oView = this.getView();

      

      oView.bindElement({
        path: "/GVRHeaderSet('" + sGvrNo + "')",
        parameters: { expand: "GVRItemSet" },
        events: {
          dataReceived: function () {
            
          },
          change: function () {
            const oCtx = oView.getBindingContext();
            if (!oCtx) {
              MessageToast.show("No data found for GVR No: " + sGvrNo);
            }
          }
        }
      });
    },

    
    formatDate: function (sValue) {
      if (!sValue) return "";
      try {
        const oDate = new Date(sValue);
        const oDateFormat = DateFormat.getDateInstance({ pattern: "dd/MM/yyyy" });
        return oDateFormat.format(oDate);
      } catch (e) {
        return sValue;
      }
    },

    onGvrSelect: function (oEvent) {
      const oSelectedItem = oEvent.getParameter("listItem");
      const oCtx = oSelectedItem.getBindingContext();
      this.getView().byId("idDetailPage").bindElement({
        path: oCtx.getPath(),
        parameters: { expand: "GVRItemSet" }
      });
    },

    onViewCustomerBill: function () {
      const oDetailPage = this.byId("idDetailPage");
      const oContext = oDetailPage.getBindingContext();
      if (!oContext) {
        MessageToast.show("Please select a GVR from the list first.");
        return;
      }
      const oData = oContext.getObject();

      this.getOwnerComponent().getRouter().navTo("CustomerPurchaseBillDetailsDISPLAY", {
        gvrNumber: encodeURIComponent(oData.GvrNo || ""),
        custMobile: encodeURIComponent(oData.GvrCustMoblNo || ""),
        totalBillValue: encodeURIComponent(oData.GvrTotlGiftValu || "")
      });
    },

    onNavBack: function () {
      const oRouter = this.getOwnerComponent().getRouter();
  oRouter.navTo("View1");
    }
  });
});
