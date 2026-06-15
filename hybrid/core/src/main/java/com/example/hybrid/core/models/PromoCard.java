package com.example.hybrid.core.models;

import org.apache.sling.api.SlingHttpServletRequest;
import org.apache.sling.models.annotations.Model;
import org.apache.sling.models.annotations.DefaultInjectionStrategy;
import org.apache.sling.models.annotations.injectorspecific.ValueMapValue;

@Model(adaptables = SlingHttpServletRequest.class,
       defaultInjectionStrategy = DefaultInjectionStrategy.OPTIONAL)
public class PromoCard {

    @ValueMapValue private String title;
    @ValueMapValue private String description;
    @ValueMapValue private String ctaText;
    @ValueMapValue private String ctaLink;
    @ValueMapValue private String image;

    public String getTitle()       { return title; }
    public String getDescription() { return description; }
    public String getCtaText()     { return ctaText; }
    public String getCtaLink()     { return ctaLink; }
    public String getImage()       { return image; }
    public boolean isEmpty()       { return title == null && description == null; }
}
