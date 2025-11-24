sap.ui.define([
    "sap/ui/core/UIComponent",
    "gvtracker/gvtracker/model/models"
], (UIComponent, models) => {
    "use strict";

    return UIComponent.extend("gvtracker.gvtracker.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            this.setModel(models.createGlobalMallModel(), "mallModel");

            this.setModel(models.createGlobalBillModel(), "globalBillModel");

            // enable routing
            this.getRouter().initialize();
        }
    });
});