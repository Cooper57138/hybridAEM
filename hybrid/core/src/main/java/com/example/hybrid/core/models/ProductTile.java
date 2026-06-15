package com.example.hybrid.core.models;

import com.google.gson.JsonObject;
import org.apache.sling.api.SlingHttpServletRequest;
import org.apache.sling.models.annotations.Model;
import org.apache.sling.models.annotations.DefaultInjectionStrategy;
import org.apache.sling.models.annotations.injectorspecific.ValueMapValue;

@Model(adaptables = SlingHttpServletRequest.class,
       defaultInjectionStrategy = DefaultInjectionStrategy.OPTIONAL)
public class ProductTile {

    @ValueMapValue private String sku;
    @ValueMapValue private String name;
    @ValueMapValue private String price;

    public String getSku()   { return sku; }
    public String getName()  { return name; }
    public String getPrice() { return price; }

    public String getPropsJson() {
        JsonObject json = new JsonObject();
        json.addProperty("sku",   sku   == null ? "" : sku);
        json.addProperty("name",  name  == null ? "" : name);
        json.addProperty("price", price == null ? "" : price);
        return json.toString();
    }
}
